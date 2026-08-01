import SimulationRepository from '#repositories/simulation_repository';
import SimulationTurnRepository from '#repositories/simulation_turn_repository';
import SimulationAnnouncementRepository from '#repositories/simulation_announcement_repository';
import SimulatorService from '#services/simulator_service';
import { extractDocumentText } from '#services/document_extractor_service';
import { announceValidator, createSimulationValidator } from '#validators/simulator';
export default class SimulatorController {
    simulationRepository;
    turnRepository;
    announcementRepository;
    simulatorService;
    constructor(simulationRepository = new SimulationRepository(), turnRepository = new SimulationTurnRepository(), announcementRepository = new SimulationAnnouncementRepository(), simulatorService = new SimulatorService()) {
        this.simulationRepository = simulationRepository;
        this.turnRepository = turnRepository;
        this.announcementRepository = announcementRepository;
        this.simulatorService = simulatorService;
    }
    async index({ inertia, auth }) {
        const simulations = await this.simulationRepository.findByUser(auth.user.id);
        return inertia.render('simulation/index', {
            simulations: simulations.map((s) => ({
                id: s.id,
                name: s.name,
                status: s.status,
                startMonth: s.startMonth,
                currentMonth: s.currentMonth,
                createdAt: s.createdAt.toISO(),
            })),
        });
    }
    async store({ request, response, auth }) {
        const { name, startMonth, context } = await request.validateUsing(createSimulationValidator);
        const simulation = await this.simulationRepository.create({
            userId: auth.user.id,
            name,
            status: 'active',
            startMonth,
            currentMonth: startMonth,
            context: context ?? null,
        });
        const initialIndicators = this.simulatorService.getInitialIndicators();
        await this.turnRepository.create({
            simulationId: simulation.id,
            month: startMonth,
            indicators: initialIndicators,
            narrative: 'Début de la simulation. La France repart sur les bases actuelles.',
            events: [],
            aiContext: null,
        });
        return response.redirect().toRoute('simulator.show', { id: simulation.id });
    }
    async show({ inertia, simulation }) {
        const [turns, announcements] = await Promise.all([this.turnRepository.findBySimulation(simulation.id), this.announcementRepository.findBySimulation(simulation.id)]);
        const currentTurn = turns.find((t) => t.month === simulation.currentMonth);
        return inertia.render('simulation/show', {
            simulation: {
                id: simulation.id,
                name: simulation.name,
                status: simulation.status,
                startMonth: simulation.startMonth,
                currentMonth: simulation.currentMonth,
                context: simulation.context,
            },
            currentIndicators: currentTurn?.indicators ?? this.simulatorService.getInitialIndicators(),
            turns: turns.map((t) => ({
                id: t.id,
                month: t.month,
                indicators: t.indicators,
                narrative: t.narrative,
                events: t.events,
            })),
            announcements: announcements.map((a) => ({
                id: a.id,
                announcedAtMonth: a.announcedAtMonth,
                text: a.text,
                status: a.status,
                eventTitle: a.aiContext?.eventTitle ?? null,
            })),
            pendingEvent: currentTurn?.pendingEvent ?? null,
            currentTurnId: currentTurn?.id ?? null,
        });
    }
    async announce({ request, response, simulation }) {
        const { text } = await request.validateUsing(announceValidator);
        const announcement = await this.announcementRepository.create({
            simulationId: simulation.id,
            announcedAtMonth: simulation.currentMonth,
            text,
            status: 'pending',
        });
        return response.json({
            id: announcement.id,
            text: announcement.text,
            announcedAtMonth: announcement.announcedAtMonth,
        });
    }
    async uploadAnnouncement({ request, response, simulation }) {
        const file = request.file('file', {
            extnames: ['pdf'],
            size: '20mb',
        });
        if (!file)
            return response.badRequest({ error: 'Aucun fichier reçu' });
        if (!file.isValid)
            return response.badRequest({ error: file.errors[0]?.message ?? 'Fichier invalide' });
        if (!file.tmpPath)
            return response.badRequest({ error: 'Fichier temporaire introuvable' });
        let text;
        try {
            text = await extractDocumentText(file.tmpPath, file.clientName);
        }
        catch (e) {
            return response.badRequest({ error: e instanceof Error ? e.message : 'Impossible de lire le fichier' });
        }
        if (!text.trim())
            return response.badRequest({ error: 'Le fichier ne contient aucun texte extractible' });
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
    async updateAnnouncement({ request, response, params, simulation }) {
        const announcement = await this.announcementRepository.find(params.announcementId);
        if (!announcement || announcement.simulationId !== simulation.id)
            return response.notFound();
        if (announcement.status !== 'pending')
            return response.badRequest({ error: 'Seules les annonces en attente peuvent être modifiées' });
        const { text } = await request.validateUsing(announceValidator);
        announcement.text = text;
        await announcement.save();
        return response.json({ id: announcement.id, text: announcement.text });
    }
    async destroyAnnouncement({ response, params, simulation }) {
        const announcement = await this.announcementRepository.find(params.announcementId);
        if (!announcement || announcement.simulationId !== simulation.id)
            return response.notFound();
        if (announcement.status !== 'pending')
            return response.badRequest({ error: 'Seules les annonces en attente peuvent être supprimées' });
        await announcement.delete();
        return response.noContent();
    }
    async nextMonth({ response, simulation }) {
        if (simulation.status !== 'active')
            return response.badRequest({ error: 'La simulation est terminée' });
        const [turns, allAnnouncements] = await Promise.all([this.turnRepository.findBySimulation(simulation.id), this.announcementRepository.findBySimulation(simulation.id)]);
        const pendingAnnouncements = allAnnouncements.filter((a) => a.status === 'pending');
        const currentTurn = turns.find((t) => t.month === simulation.currentMonth);
        if (!currentTurn)
            return response.badRequest({ error: 'Aucun tour actif trouvé' });
        const nextMonth = SimulatorService.incrementMonth(simulation.currentMonth);
        let result;
        try {
            result = await this.simulatorService.advanceMonth(simulation, currentTurn, nextMonth, turns, allAnnouncements);
        }
        catch (e) {
            return response.internalServerError({ error: e instanceof Error ? e.message : 'Erreur Claude' });
        }
        const newTurn = await this.turnRepository.create({
            simulationId: simulation.id,
            month: nextMonth,
            indicators: result.indicators,
            narrative: result.narrative,
            events: result.events,
            aiContext: result.aiContext,
            pendingEvent: result.pendingEvent,
        });
        simulation.currentMonth = nextMonth;
        await Promise.all([
            simulation.save(),
            ...pendingAnnouncements.map((a) => {
                a.status = 'processed';
                return a.save();
            }),
        ]);
        return response.json({
            month: newTurn.month,
            indicators: newTurn.indicators,
            narrative: newTurn.narrative,
            events: newTurn.events,
            pendingEvent: newTurn.pendingEvent,
            currentTurnId: newTurn.id,
        });
    }
    async respondEvent({ request, response, simulation }) {
        const currentTurn = await this.turnRepository.findForMonth(simulation.id, simulation.currentMonth);
        if (!currentTurn)
            return response.notFound();
        const text = request.input('response', '').trim();
        const eventTitle = currentTurn.pendingEvent?.title ?? null;
        const [announcement] = await Promise.all([
            text
                ? this.announcementRepository.create({
                    simulationId: simulation.id,
                    announcedAtMonth: simulation.currentMonth,
                    text,
                    status: 'pending',
                    aiContext: eventTitle ? { eventTitle } : null,
                })
                : Promise.resolve(null),
            this.turnRepository.clearPendingEvent(currentTurn.id, text || null, currentTurn.aiContext),
        ]);
        return response.json({ announcementId: announcement?.id ?? null });
    }
    async advisor({ request, response, simulation }) {
        const rawMessages = request.input('messages');
        if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
            return response.badRequest({ error: 'Messages requis' });
        }
        const messages = rawMessages
            .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
            .map((m) => ({ role: m.role, content: m.content }));
        if (!messages.length)
            return response.badRequest({ error: 'Messages invalides' });
        const [turns, announcements] = await Promise.all([this.turnRepository.findBySimulation(simulation.id), this.announcementRepository.findBySimulation(simulation.id)]);
        response.header('Content-Type', 'text/event-stream');
        response.header('Cache-Control', 'no-cache');
        response.header('X-Accel-Buffering', 'no');
        const nodeRes = response.response;
        nodeRes.flushHeaders();
        try {
            const textStream = this.simulatorService.streamAdvisor(simulation, turns, announcements, messages);
            for await (const text of textStream) {
                nodeRes.write(`data: ${JSON.stringify({ text })}\n\n`);
            }
            nodeRes.write('data: [DONE]\n\n');
        }
        catch (e) {
            nodeRes.write(`data: ${JSON.stringify({ error: e instanceof Error ? e.message : 'Erreur' })}\n\n`);
        }
        nodeRes.end();
    }
    async destroy({ response, simulation }) {
        await simulation.delete();
        return response.redirect().toRoute('simulator.index');
    }
}
