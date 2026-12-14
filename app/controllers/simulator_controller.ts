import { type HttpContext } from '@adonisjs/core/http';
import SimulationRepository from '#repositories/simulation_repository';
import SimulationTurnRepository from '#repositories/simulation_turn_repository';
import SimulationAnnouncementRepository from '#repositories/simulation_announcement_repository';
import SimulatorService, { ClaudeResponseError } from '#services/simulator_service';
import type SimulationAnnouncement from '#models/simulation_announcement';
import CreditService from '#services/credit_service';
import AiUsageLogRepository from '#repositories/ai_usage_log_repository';
import creditsConfig from '#config/credits';
import AiActionEnum from '#types/enum/ai_action_enum';
import logger from '@adonisjs/core/services/logger';
import { extractDocumentText } from '#services/document_extractor_service';
import { announceValidator, createSimulationValidator, respondEventValidator, visibleIndicatorsValidator } from '#validators/simulator';
import UserRepository from '#repositories/user_repository';
import { DEFAULT_REGIMES } from '#types/simulation_regimes';
import { DEFAULT_VISIBLE_INDICATORS, INDICATOR_KEYS, type IndicatorKey } from '#types/simulation_indicators';

export default class SimulatorController {
    constructor(
        private readonly simulationRepository: SimulationRepository = new SimulationRepository(),
        private readonly turnRepository: SimulationTurnRepository = new SimulationTurnRepository(),
        private readonly announcementRepository: SimulationAnnouncementRepository = new SimulationAnnouncementRepository(),
        private readonly simulatorService: SimulatorService = new SimulatorService(),
        private readonly creditService: CreditService = new CreditService(),
        private readonly usageLogRepository: AiUsageLogRepository = new AiUsageLogRepository(),
        private readonly userRepository: UserRepository = new UserRepository()
    ) {}

    /** Choix des indicateurs affichés, propre à chaque joueur et commun à toutes ses parties. */
    public async updateVisibleIndicators({ request, auth, response }: HttpContext) {
        const { keys } = await request.validateUsing(visibleIndicatorsValidator);
        await this.userRepository.updateVisibleIndicators(auth.user!.id, keys ?? null);
        return response.ok({ visibleIndicators: this.visibleIndicatorsOf(keys ?? null) });
    }

    private visibleIndicatorsOf(stored: string[] | null): IndicatorKey[] {
        if (!stored) return DEFAULT_VISIBLE_INDICATORS;
        // Ordre de référence ; ignore un indicateur supprimé depuis l'enregistrement du choix.
        return INDICATOR_KEYS.filter((key) => stored.includes(key));
    }

    private serializeAnnouncement(a: SimulationAnnouncement) {
        return {
            id: a.id,
            announcedAtMonth: a.announcedAtMonth,
            effectiveMonth: a.effectiveMonth,
            text: a.text,
            status: a.status,
            eventTitle: (a.aiContext?.eventTitle as string | undefined) ?? null,
            outcome: a.outcome,
            outcomeSummary: a.outcomeSummary,
            outcomeMonth: a.outcomeMonth,
            preparation: a.preparation,
            preparationReason: a.preparationReason,
        };
    }

    public async index({ inertia, auth }: HttpContext) {
        const simulations = await this.simulationRepository.findByUser(auth.user!.id);
        const regimes = await this.turnRepository.currentRegimesBySimulation(simulations.map((s) => s.id));

        return inertia.render('simulation/index', {
            simulations: simulations.map((s) => ({
                regimes: regimes.get(s.id) ?? DEFAULT_REGIMES,
                id: s.id,
                name: s.name,
                status: s.status,
                startMonth: s.startMonth,
                currentMonth: s.currentMonth,
                createdAt: s.createdAt.toISO()!,
            })),
        });
    }

    public async store({ request, response, auth }: HttpContext) {
        const { name, startMonth } = await request.validateUsing(createSimulationValidator);

        const simulation = await this.simulationRepository.create({
            userId: auth.user!.id,
            name,
            status: 'active',
            startMonth,
            currentMonth: startMonth,
            // Pas de contexte de départ : toute partie part de la France actuelle (seules d'anciennes parties en ont un).
            context: null,
        });

        const initialIndicators = this.simulatorService.getInitialIndicators();

        await this.turnRepository.create({
            simulationId: simulation.id,
            month: startMonth,
            indicators: initialIndicators,
            // Toute partie part de la France actuelle : le régime ne change qu'en cours de jeu.
            regimes: DEFAULT_REGIMES,
            narrative: 'Début de la simulation. La France repart sur les bases actuelles.',
            events: [],
            aiContext: null,
        });

        return response.redirect().toRoute('simulator.show', { id: simulation.id });
    }

    public async show({ inertia, simulation, auth }: HttpContext) {
        const [turns, announcements, advanceMonthEstimate, advisorEstimate] = await Promise.all([
            this.turnRepository.findBySimulation(simulation.id),
            this.announcementRepository.findBySimulation(simulation.id),
            this.usageLogRepository.estimateCredits(AiActionEnum.ADVANCE_MONTH, simulation.id),
            this.usageLogRepository.estimateCredits(AiActionEnum.ADVISOR, simulation.id),
        ]);

        const currentTurn = turns.find((t) => t.month === simulation.currentMonth);

        return inertia.render('simulation/show', {
            creditInfo: {
                dailyRefillFloor: creditsConfig.dailyRefill.floor,
                estimates: { advanceMonth: advanceMonthEstimate, advisor: advisorEstimate },
            },
            simulation: {
                id: simulation.id,
                name: simulation.name,
                status: simulation.status,
                startMonth: simulation.startMonth,
                currentMonth: simulation.currentMonth,
                context: simulation.context,
            },
            // Complétés par les valeurs initiales : un indicateur ajouté depuis le dernier tour part de là au tour suivant.
            currentIndicators: this.simulatorService.withAllIndicators(currentTurn?.indicators),
            visibleIndicators: this.visibleIndicatorsOf(auth.user!.visibleIndicators),
            turns: turns.map((t) => ({
                id: t.id,
                month: t.month,
                indicators: t.indicators,
                regimes: t.regimes,
                narrative: t.narrative,
                events: t.events,
            })),
            announcements: announcements.map((a) => this.serializeAnnouncement(a)),
            pendingEvents: currentTurn?.pendingEvents ?? [],
            currentTurnId: currentTurn?.id ?? null,
        });
    }

    public async announce({ request, response, simulation }: HttpContext) {
        const { text, effectiveMonth } = await request.validateUsing(announceValidator);

        const announcement = await this.announcementRepository.create({
            simulationId: simulation.id,
            announcedAtMonth: simulation.currentMonth,
            effectiveMonth: effectiveMonth ?? null,
            text,
            status: 'pending',
        });

        return response.json({
            id: announcement.id,
            text: announcement.text,
            announcedAtMonth: announcement.announcedAtMonth,
            effectiveMonth: announcement.effectiveMonth,
        });
    }

    public async uploadAnnouncement({ request, response, simulation }: HttpContext) {
        const file = request.file('file', {
            extnames: ['pdf'],
            size: '20mb',
        });

        if (!file) return response.badRequest({ error: 'Aucun fichier reçu' });
        if (!file.isValid) return response.badRequest({ error: file.errors[0]?.message ?? 'Fichier invalide' });
        if (!file.tmpPath) return response.badRequest({ error: 'Fichier temporaire introuvable' });

        let text: string;
        try {
            text = await extractDocumentText(file.tmpPath, file.clientName);
        } catch (e) {
            return response.badRequest({ error: e instanceof Error ? e.message : 'Impossible de lire le fichier' });
        }

        if (!text.trim()) return response.badRequest({ error: 'Le fichier ne contient aucun texte extractible' });

        const announcement = await this.announcementRepository.create({
            simulationId: simulation.id,
            announcedAtMonth: simulation.currentMonth,
            text: `[${file.clientName}]\n\n${text.trim()}`,
            status: 'pending',
        });

        return response.json({
            id: announcement.id,
            text: announcement.text,
            announcedAtMonth: announcement.announcedAtMonth,
        });
    }

    public async updateAnnouncement({ request, response, params, simulation }: HttpContext) {
        const announcement = await this.announcementRepository.find(params.announcementId);
        if (!announcement || announcement.simulationId !== simulation.id) return response.notFound();
        if (announcement.status !== 'pending') return response.badRequest({ error: 'Seules les annonces en attente peuvent être modifiées' });

        const { text, effectiveMonth } = await request.validateUsing(announceValidator);
        announcement.text = text;
        announcement.effectiveMonth = effectiveMonth ?? null;
        await announcement.save();

        return response.json({ id: announcement.id, text: announcement.text, effectiveMonth: announcement.effectiveMonth });
    }

    public async destroyAnnouncement({ response, params, simulation }: HttpContext) {
        const announcement = await this.announcementRepository.find(params.announcementId);
        if (!announcement || announcement.simulationId !== simulation.id) return response.notFound();
        if (announcement.status !== 'pending') return response.badRequest({ error: 'Seules les annonces en attente peuvent être supprimées' });

        await announcement.delete();
        return response.noContent();
    }

    public async nextMonth({ response, simulation, auth, i18n }: HttpContext) {
        if (simulation.status !== 'active') return response.badRequest({ error: 'La simulation est terminée' });

        const user = auth.user!;
        if (user.creditBalance <= 0) {
            return response.paymentRequired({ error: i18n.t('messages.credits.insufficient'), code: 'insufficient_credits', balance: user.creditBalance });
        }
        if (!(await this.creditService.acquireActionLock(user.id))) {
            return response.conflict({ error: i18n.t('messages.credits.actionInProgress'), code: 'action_in_progress' });
        }

        try {
            const [turns, allAnnouncements] = await Promise.all([this.turnRepository.findBySimulation(simulation.id), this.announcementRepository.findBySimulation(simulation.id)]);

            const currentTurn = turns.find((t) => t.month === simulation.currentMonth);
            if (!currentTurn) return response.badRequest({ error: 'Aucun tour actif trouvé' });

            const nextMonth = SimulatorService.incrementMonth(simulation.currentMonth);

            let result;
            try {
                result = await this.simulatorService.advanceMonth(simulation, currentTurn, nextMonth, turns, allAnnouncements);
            } catch (e) {
                // Réponse inexploitable : les tokens sont perdus pour nous, pas facturés au joueur.
                if (e instanceof ClaudeResponseError) {
                    await this.creditService.recordUsage({ userId: user.id, simulationId: simulation.id, action: AiActionEnum.ADVANCE_MONTH, model: e.model, usage: e.usage, charge: false });
                }
                return response.internalServerError({ error: e instanceof Error ? e.message : 'Erreur Claude' });
            }

            const newTurn = await this.turnRepository.create({
                simulationId: simulation.id,
                month: nextMonth,
                indicators: result.indicators,
                regimes: result.regimes,
                narrative: result.narrative,
                events: result.events,
                aiContext: result.aiContext,
                pendingEvents: result.pendingEvents,
            });

            // Verdict de chaque mesure due : une mesure retardée reste en attente un mois de plus, les autres sont traitées (une mesure bloquée ne s'applique jamais).
            const verdicts = new Map(result.measureVerdicts.map((verdict) => [verdict.announcementId, verdict]));
            const dueAnnouncements = allAnnouncements.filter((a) => verdicts.has(a.id));
            for (const announcement of dueAnnouncements) {
                const verdict = verdicts.get(announcement.id)!;
                announcement.outcome = verdict.outcome;
                announcement.outcomeSummary = verdict.summary;
                announcement.outcomeMonth = nextMonth;
                announcement.preparation = verdict.preparation;
                announcement.preparationReason = verdict.preparationReason;
                if (verdict.clamped) logger.info({ simulationId: simulation.id, announcementId: announcement.id, verdict }, 'Measure verdict capped by its preparation');
                if (verdict.outcome === 'delayed') announcement.effectiveMonth = SimulatorService.incrementMonth(nextMonth);
                else announcement.status = 'processed';
            }

            simulation.currentMonth = nextMonth;
            await Promise.all([simulation.save(), ...dueAnnouncements.map((a) => a.save())]);

            // Débit seulement une fois le tour enregistré : le joueur ne paie que ce qu'il a obtenu.
            const credits = await this.creditService.recordUsage({
                userId: user.id,
                simulationId: simulation.id,
                action: AiActionEnum.ADVANCE_MONTH,
                model: result.model,
                usage: result.usage,
                charge: true,
            });

            return response.json({
                month: newTurn.month,
                indicators: newTurn.indicators,
                regimes: newTurn.regimes,
                narrative: newTurn.narrative,
                events: newTurn.events,
                pendingEvents: newTurn.pendingEvents,
                currentTurnId: newTurn.id,
                announcements: dueAnnouncements.map((a) => this.serializeAnnouncement(a)),
                credits: { charged: credits.charged, balance: credits.balance ?? user.creditBalance },
            });
        } finally {
            await this.creditService.releaseActionLock(user.id);
        }
    }

    public async respondEvent({ request, response, simulation }: HttpContext) {
        const currentTurn = await this.turnRepository.findForMonth(simulation.id, simulation.currentMonth);
        if (!currentTurn) return response.notFound();

        const { eventId, response: responseText } = await request.validateUsing(respondEventValidator);
        const text = (responseText ?? '').trim();

        const resolved = await this.turnRepository.resolvePendingEvent(currentTurn, eventId, text || null);
        if (!resolved) return response.notFound({ error: 'Événement introuvable ou déjà résolu' });

        const announcement = text
            ? await this.announcementRepository.create({
                  simulationId: simulation.id,
                  announcedAtMonth: simulation.currentMonth,
                  text,
                  status: 'pending',
                  aiContext: { eventTitle: resolved.title },
              })
            : null;

        return response.json({ announcementId: announcement?.id ?? null });
    }

    public async advisor({ request, response, simulation, auth, i18n }: HttpContext) {
        const rawMessages = request.input('messages') as Array<{ role: string; content: string }> | undefined;
        if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
            return response.badRequest({ error: 'Messages requis' });
        }

        const messages = rawMessages
            .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
            .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

        if (!messages.length) return response.badRequest({ error: 'Messages invalides' });

        const user = auth.user!;
        if (user.creditBalance <= 0) {
            return response.paymentRequired({ error: i18n.t('messages.credits.insufficient'), code: 'insufficient_credits', balance: user.creditBalance });
        }
        if (!(await this.creditService.acquireActionLock(user.id))) {
            return response.conflict({ error: i18n.t('messages.credits.actionInProgress'), code: 'action_in_progress' });
        }

        try {
            const [turns, announcements] = await Promise.all([this.turnRepository.findBySimulation(simulation.id), this.announcementRepository.findBySimulation(simulation.id)]);

            response.header('Content-Type', 'text/event-stream');
            response.header('Cache-Control', 'no-cache');
            response.header('X-Accel-Buffering', 'no');

            const nodeRes = response.response;
            nodeRes.flushHeaders();

            try {
                const { textStream, finalMessage } = this.simulatorService.streamAdvisor(simulation, turns, announcements, messages);
                for await (const text of textStream) {
                    nodeRes.write(`data: ${JSON.stringify({ text })}\n\n`);
                }

                const message = await finalMessage();
                const credits = await this.creditService.recordUsage({
                    userId: user.id,
                    simulationId: simulation.id,
                    action: AiActionEnum.ADVISOR,
                    model: message.model,
                    usage: message.usage,
                    charge: true,
                });
                nodeRes.write(`data: ${JSON.stringify({ credits: { charged: credits.charged, balance: credits.balance ?? user.creditBalance } })}\n\n`);
                nodeRes.write('data: [DONE]\n\n');
            } catch (e) {
                // Flux interrompu : la consommation partielle n'est pas connue, rien n'est facturé.
                logger.error({ err: e, simulationId: simulation.id }, 'advisor stream failed');
                nodeRes.write(`data: ${JSON.stringify({ error: e instanceof Error ? e.message : 'Erreur' })}\n\n`);
            }

            nodeRes.end();
        } finally {
            await this.creditService.releaseActionLock(user.id);
        }
    }

    public async destroy({ response, simulation }: HttpContext) {
        await simulation.delete();

        return response.redirect().toRoute('simulator.index');
    }
}
