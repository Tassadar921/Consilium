import { randomUUID } from 'node:crypto';
import Anthropic from '@anthropic-ai/sdk';
import env from '#start/env';
import type { SimulationIndicators, SimulationEvent, PendingEvent } from '#models/simulation_turn';
import { INDICATOR_DEFINITIONS, initialIndicators } from '#types/simulation_indicators';
import { DEFAULT_REGIME, REGIME_DEFINITIONS, REGIME_KEYS, isRegimeKey, type RegimeKey } from '#types/simulation_regimes';
import type Simulation from '#models/simulation';
import type SimulationTurn from '#models/simulation_turn';
import type SimulationAnnouncement from '#models/simulation_announcement';

export type AdvanceMonthResult = {
    indicators: SimulationIndicators;
    regime: RegimeKey;
    narrative: string;
    events: SimulationEvent[];
    aiContext: Record<string, unknown>;
    pendingEvents: PendingEvent[];
    /** Modèle réellement utilisé et tokens consommés, pour la facturation. */
    model: string;
    usage: Anthropic.Usage;
};

export type AdvisorStream = {
    textStream: AsyncGenerator<string>;
    /** Résout le message complet (avec `usage`) une fois le flux terminé. */
    finalMessage: () => Promise<Anthropic.Message>;
};

/** Appel Claude abouti mais réponse inexploitable : les tokens ont été consommés et doivent être journalisés. */
export class ClaudeResponseError extends Error {
    constructor(
        message: string,
        readonly model: string,
        readonly usage: Anthropic.Usage
    ) {
        super(message);
    }
}

export default class SimulatorService {
    private client: Anthropic;

    constructor() {
        this.client = new Anthropic({ apiKey: env.get('ANTHROPIC_API_KEY') });
    }

    getInitialIndicators(): SimulationIndicators {
        return initialIndicators();
    }

    /** Complète les indicateurs d'un tour (un indicateur ajouté depuis n'y figure pas) avec leur valeur initiale. */
    withAllIndicators(indicators: Partial<SimulationIndicators> | null | undefined): SimulationIndicators {
        return { ...initialIndicators(), ...indicators };
    }

    streamAdvisor(simulation: Simulation, turns: SimulationTurn[], announcements: SimulationAnnouncement[], messages: Array<{ role: 'user' | 'assistant'; content: string }>): AdvisorStream {
        const systemPrompt = this.buildAdvisorSystemPrompt(simulation, turns, announcements);
        const stream = this.client.messages.stream({
            model: env.get('ANTHROPIC_MODEL'),
            max_tokens: 2048,
            // Le prompt système contient tout l'historique et reste identique entre les questions d'un même mois : mis en cache, il est relu à 10 % du prix.
            system: [{ type: 'text', text: systemPrompt, cache_control: { type: 'ephemeral' } }],
            messages,
        });

        async function* textStream(): AsyncGenerator<string> {
            for await (const event of stream) {
                if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
                    yield event.delta.text;
                }
            }
        }

        return { textStream: textStream(), finalMessage: () => stream.finalMessage() };
    }

    async advanceMonth(simulation: Simulation, currentTurn: SimulationTurn, nextMonth: string, allTurns: SimulationTurn[], allAnnouncements: SimulationAnnouncement[]): Promise<AdvanceMonthResult> {
        const systemPrompt = this.buildSystemPrompt(simulation);
        const currentRegime = this.regimeOf(currentTurn);
        const indicatorsDescription = this.formatIndicators(this.withAllIndicators(currentTurn.indicators));

        const pending = allAnnouncements.filter((a) => a.status === 'pending');
        const processed = allAnnouncements.filter((a) => a.status === 'processed');
        const duePending = pending.filter((a) => !a.effectiveMonth || a.effectiveMonth <= nextMonth);
        const scheduledPending = pending.filter((a) => a.effectiveMonth && a.effectiveMonth > nextMonth);

        const processedText =
            processed.length > 0
                ? `\nRéformes en vigueur (appliquées lors des mois précédents) :\n${processed
                      .map((a, i) => {
                          const since = a.effectiveMonth ?? a.announcedAtMonth;
                          return `${i + 1}. [en vigueur depuis ${this.formatMonth(since)}, ${this.monthsDiff(since, nextMonth)} mois d'application] ${a.text.substring(0, 800).trim()}`;
                      })
                      .join('\n')}`
                : '';

        const activeAnnouncementsText =
            duePending.length > 0
                ? `\nMesures qui entrent en vigueur ce mois-ci :\n${duePending
                      .map((a, i) => {
                          const delayed = a.effectiveMonth && a.announcedAtMonth !== a.effectiveMonth;
                          const prefix = delayed ? `[annoncée en ${this.formatMonth(a.announcedAtMonth)}, prend effet ce mois comme prévu] ` : '';
                          return `${i + 1}. ${prefix}${a.text.substring(0, 800).trim()}`;
                      })
                      .join('\n')}`
                : "\nAucune mesure n'entre en vigueur ce mois-ci.";

        const scheduledText =
            scheduledPending.length > 0
                ? `\nMesures déjà annoncées mais pas encore en vigueur (n'en tiens pas encore compte comme appliquées, mais des effets d'anticipation — marchés, opinion, acteurs concernés — sont possibles) :\n${scheduledPending
                      .map((a, i) => `${i + 1}. [entrée en vigueur prévue en ${this.formatMonth(a.effectiveMonth!)}] ${a.text.substring(0, 800).trim()}`)
                      .join('\n')}`
                : '';

        const recentHistory =
            allTurns.length > 0
                ? `\nHistorique récent (${Math.min(3, allTurns.length)} derniers mois) :\n${allTurns
                      .slice(-3)
                      .map((t) => `- ${this.formatMonth(t.month)} : ${t.narrative.substring(0, 200)}...`)
                      .join('\n')}`
                : '';

        const eventHistoryText = this.buildEventHistoryText(allTurns);

        const previousEventsText = (() => {
            const events = currentTurn.pendingEvents ?? [];
            if (!events.length) return '';
            const outcomes = (currentTurn.aiContext?.pendingEventOutcomes as Record<string, { title: string; response: string | null }> | undefined) ?? {};
            return `\n${events
                .map((event) => {
                    const response = outcomes[event.id]?.response?.trim();
                    if (response) return `Réponse gouvernementale à l'événement "${event.title}" : ${response}`;
                    return `Événement survenu sans réponse gouvernementale : "${event.title}" (${event.description}). Le gouvernement n'a pris aucune décision — tiens-en compte dans les conséquences ce mois-ci.`;
                })
                .join('\n')}`;
        })();

        const userPrompt = `Nous sommes maintenant en ${this.formatMonth(nextMonth)}.

État de la France à fin ${this.formatMonth(currentTurn.month)} :
Régime politique : ${REGIME_DEFINITIONS[currentRegime].name} (${currentRegime}). ${REGIME_DEFINITIONS[currentRegime].legitimacy}
${indicatorsDescription}
${processedText}
${activeAnnouncementsText}
${scheduledText}
${previousEventsText}
${recentHistory}
${eventHistoryText}

Simule l'évolution de la France pour le mois de ${this.formatMonth(nextMonth)}. Tiens compte :
- Des effets progressifs et cumulatifs de chaque mesure (certaines mettent du temps à produire leurs effets)
- De la conjoncture économique européenne et mondiale
- Des dynamiques politiques et sociales internes

Réponds UNIQUEMENT avec un objet JSON valide, sans markdown, sans texte avant ou après :
{
  "regime": "<régime en vigueur à la fin du mois, l'un de : ${REGIME_KEYS.join(', ')} ; le même qu'aujourd'hui (${currentRegime}) sauf changement de régime>",
  "indicators": {
${INDICATOR_DEFINITIONS.map((definition) => `    "${definition.key}": <nombre>`).join(',\n')}
  },
  "narrative": "Narration journalistique du mois : ce qui s'est passé, les tensions, les résultats visibles des réformes, l'ambiance politique et sociale (4-6 paragraphes)",
  "events": [
    {
      "title": "Titre court de l'événement",
      "description": "Description en 1-2 phrases",
      "type": "economic|political|social|international|environmental"
    }
  ],
  "pendingEvents": []
}

Les events doivent être entre 0 et 4, seulement s'il se passe quelque chose de notable. Aucun ne doit reprendre un événement déjà listé dans "Événements déjà survenus" ci-dessus, ni relancer à l'identique une situation déjà résolue.
Le tableau pendingEvents est vide la plupart du temps (0 élément). Il contient normalement 0 ou 1 élément ; 2 éléments simultanés doivent rester rares et seulement si le contexte le justifie clairement (crises multiples et indépendantes). Chaque élément a la forme { "title": "...", "description": "...", "type": "economic|political|social|international|environmental", "advisorBrief": "Conseil du Conseiller d'État en 1-2 phrases max" }.`;

        const aiContext = {
            systemPrompt,
            userPrompt,
            currentMonth: currentTurn.month,
            nextMonth,
            indicators: this.withAllIndicators(currentTurn.indicators),
            regime: currentRegime,
            pendingCount: pending.length,
            processedCount: processed.length,
        };

        const message = await this.client.messages.create({
            model: env.get('ANTHROPIC_MODEL'),
            max_tokens: 4096,
            messages: [{ role: 'user', content: userPrompt }],
            // Stable d'un tour à l'autre pour une même partie : mis en cache entre deux tours rapprochés (TTL 5 min).
            system: [{ type: 'text', text: systemPrompt, cache_control: { type: 'ephemeral' } }],
        });

        const content = message.content[0];
        if (content?.type !== 'text') throw new ClaudeResponseError('Unexpected response type from Claude', message.model, message.usage);

        let parsed;
        try {
            parsed = this.parseJson(content.text);
        } catch (e) {
            throw new ClaudeResponseError(e instanceof Error ? e.message : 'Invalid JSON from Claude', message.model, message.usage);
        }
        const pendingEvents: PendingEvent[] = (parsed.pendingEvents ?? []).map((e: Omit<PendingEvent, 'id'>) => ({ id: randomUUID(), ...e }));

        return {
            indicators: this.sanitizeIndicators(parsed.indicators, this.withAllIndicators(currentTurn.indicators)),
            // Valeur inconnue : le régime ne change pas.
            regime: isRegimeKey(parsed.regime) ? parsed.regime : currentRegime,
            narrative: parsed.narrative,
            events: parsed.events ?? [],
            aiContext,
            pendingEvents,
            model: message.model,
            usage: message.usage,
        };
    }

    private buildEventHistoryText(allTurns: SimulationTurn[]): string {
        const titles: string[] = [];
        for (const turn of allTurns) {
            for (const event of turn.events ?? []) titles.push(event.title);
            for (const event of turn.pendingEvents ?? []) titles.push(event.title);
        }
        if (!titles.length) return '';
        return `\nÉvénements déjà survenus dans cette simulation (ne les répète jamais à l'identique ou quasi-identique, et ne relance pas une situation déjà résolue sans un développement narratif clairement nouveau) :\n${titles.map((t) => `- ${t}`).join('\n')}`;
    }

    private buildAdvisorSystemPrompt(simulation: Simulation, turns: SimulationTurn[], announcements: SimulationAnnouncement[]): string {
        const context = simulation.context ? `\nContexte de la simulation : ${simulation.context}` : '';
        const currentRegime = turns.length ? this.regimeOf(turns[turns.length - 1]) : DEFAULT_REGIME;

        const pendingMeasures = announcements.filter((a) => a.status === 'pending');
        const pendingText = pendingMeasures.length ? `\n\n## Mesures en attente d'application (mois en cours)\n${pendingMeasures.map((a) => `- ${a.text.substring(0, 1000).trim()}`).join('\n')}` : '';

        const turnsText = turns
            .map((t, index) => {
                const regime = this.regimeOf(t);
                const regimeChange = index > 0 && regime !== this.regimeOf(turns[index - 1]) ? `\nChangement de régime : ${REGIME_DEFINITIONS[regime].name}` : '';
                const monthAnnouncements = announcements.filter((a) => a.announcedAtMonth === t.month);
                const announcementsText = monthAnnouncements.length ? `\nMesures annoncées :\n${monthAnnouncements.map((a) => `  • ${a.text.substring(0, 600).trim()}`).join('\n')}` : '';
                return `### ${this.formatMonth(t.month)}${regimeChange}\nIndicateurs : ${this.formatIndicatorsShort(t.indicators)}\nChronique : ${t.narrative}${announcementsText}`;
            })
            .join('\n\n');

        return `Tu es le Conseiller d'État personnel du Chef du gouvernement dans cette simulation de gouvernance de la France. Tu as accès à l'intégralité de l'historique de la simulation.

Ton rôle :
- Analyser objectivement la situation politique, économique et sociale
- Conseiller sur les prochaines décisions et priorités
- Répondre aux questions sur des dossiers spécifiques
- Anticiper les risques, identifier les opportunités
- Être honnête, y compris critique, sur les effets des décisions passées

Tu parles directement au Chef du gouvernement, en français, avec un ton professionnel et direct. Tu peux proposer des mesures concrètes et chiffrées.

Contrainte impérative : tes réponses doivent tenir en 2 000 tokens maximum. Sois concis et dense : priorise les informations essentielles, évite les introductions et conclusions superflues, va droit au but.

---
Simulation : "${simulation.name}"
Démarrée en : ${this.formatMonth(simulation.startMonth)}
Mois actuel : ${this.formatMonth(simulation.currentMonth)}
Régime politique actuel : ${REGIME_DEFINITIONS[currentRegime].name}. ${REGIME_DEFINITIONS[currentRegime].legitimacy}
Indicateur « soutien de la base du pouvoir » dans ce régime : ${REGIME_DEFINITIONS[currentRegime].powerBase}.${context}${pendingText}

---
## Historique complet

${turnsText || "La simulation vient de démarrer, aucun mois simulé pour l'instant."}`;
    }

    private formatIndicatorsShort(indicators: SimulationIndicators): string {
        return [
            `PIB ${indicators.gdp_growth > 0 ? '+' : ''}${indicators.gdp_growth.toFixed(1)}%`,
            `Chômage ${indicators.unemployment.toFixed(1)}%`,
            `Inflation ${indicators.inflation.toFixed(1)}%`,
            `Déficit ${indicators.deficit_pct_gdp.toFixed(1)}% PIB`,
            `Dette ${indicators.debt_pct_gdp.toFixed(1)}% PIB`,
            `Spread ${indicators.sovereign_spread.toFixed(0)}pb`,
            `Popularité ${indicators.popularity.toFixed(0)}%`,
            // Absent des tours joués avant l'ajout de cet indicateur.
            indicators.power_base_support === undefined ? null : `Soutien de la base du pouvoir ${indicators.power_base_support.toFixed(0)}%`,
            `Tension ${indicators.social_tension.toFixed(0)}/100`,
        ]
            .filter(Boolean)
            .join(' | ');
    }

    private buildSystemPrompt(simulation: Simulation): string {
        const context = simulation.context ? `\n\nContexte particulier de cette simulation : ${simulation.context}` : '';

        return `Tu es un moteur de simulation politique et économique pour la France. Tu simules de manière réaliste et impartiale les conséquences des décisions gouvernementales.

Principes fondamentaux :
- Réalisme total : base-toi sur des mécanismes économiques, sociaux et politiques réels
- Aucun biais idéologique : les réformes de droite, de gauche, libérales ou étatistes ont toutes des avantages et inconvénients réels selon le contexte
- Complexité et nuance : les effets sont rarement univoques, il y a toujours des gagnants et des perdants, des effets secondaires, des délais
- Cohérence temporelle : les effets s'accumulent et interagissent, le contexte évolue
- Données chiffrées : les indicateurs doivent évoluer de manière réaliste et progressive, pas de sauts brutaux irréalistes

Événements imprévus :
De ta propre initiative, environ 1 mois sur 3, introduis un événement inattendu indépendant des décisions du gouvernement. Cet événement doit émerger naturellement du contexte de la simulation : l'état des indicateurs, la période de l'année, la conjoncture internationale fictive, les tensions latentes identifiables dans l'historique. Il peut être positif ou négatif, de toute nature (économique, social, climatique, politique, international, technologique, culturel...). Il doit être spécifique et incarné — pas un événement générique, mais quelque chose qui s'inscrit dans la réalité de cette simulation particulière.

Non-répétition (règle impérative) : le message utilisateur te fournit la liste des événements déjà survenus dans cette simulation. N'en réintroduis jamais un à l'identique ou quasi-identique, et ne relance pas une situation déjà résolue (grève, crise, tension diplomatique...) sans un développement narratif clairement nouveau qui justifie sa réapparition. Chaque événement doit faire progresser l'histoire de la simulation, pas la boucler sur elle-même.

Diversité de la conjoncture internationale : assure-toi qu'une part régulière des événements (environ 1 sur 3 en moyenne sur la durée de la simulation) relève de l'actualité internationale, sous des formes variées et non répétitives, par exemple : sommet international (G7, G20, Conseil européen, COP, sommet bilatéral), conflit armé ou guerre à l'étranger et ses répercussions sur la France (énergie, réfugiés, marchés, alliances militaires), visite diplomatique (chef d'État ou de gouvernement étranger en France, ou déplacement du gouvernement français à l'étranger), reconfiguration politique majeure dans un autre pays (chute de gouvernement, coup d'État, changement de régime, crise constitutionnelle), élection dans un pays dont le résultat affecte les intérêts français (Union européenne, États-Unis, pays producteurs d'énergie, partenaires commerciaux ou militaires majeurs), tensions ou accords commerciaux, sanctions internationales, crise financière ou monétaire étrangère, négociation ou rupture d'alliance. Varie les pays, les formes et les enjeux d'un événement à l'autre.

Événements nécessitant une réponse du joueur (pendingEvents) :
Environ 1 mois sur 3, si un événement significatif (imprévu ou découlant du contexte) justifie une décision gouvernementale directe, ajoute un élément au tableau "pendingEvents". Un événement de ce type représente un défi ou une opportunité qui appelle une réponse concrète du chef du gouvernement. Il peut ou non coïncider avec un événement déjà dans la liste "events". Le champ "advisorBrief" doit être une recommandation directe du Conseiller d'État en 1-2 phrases maximum : ce qu'il suggère de faire et pourquoi, de façon dense et professionnelle. Les mois sans situation particulière retournent un tableau vide. Il est possible, rarement, d'avoir deux pendingEvents indépendants le même mois si le contexte le justifie clairement (deux crises distinctes qui se chevauchent) — ce doit rester l'exception.

Régime politique :
La France n'est pas figée dans ses institutions actuelles : le régime fait partie de l'état de la simulation et peut changer. Régimes possibles :
${REGIME_KEYS.map((key) => `- ${key} (${REGIME_DEFINITIONS[key].name}) : ${REGIME_DEFINITIONS[key].legitimacy} L'indicateur power_base_support y mesure la ${REGIME_DEFINITIONS[key].powerBase}.`).join('\n')}
Règles :
- Les mécanismes que tu simules respectent le régime en cours : pas de motion de censure ni d'élection libre en dictature, pas de passage en force contre le Parlement en démocratie représentative sans conséquences, référendums en démocratie directe, etc.
- Un changement de régime est rare et doit être crédible : coup d'État, révolution, réforme constitutionnelle adoptée, référendum, ou décision du dirigeant (dissoudre durablement le Parlement, suspendre la Constitution, gouverner par décret…) qui trouve ou non les soutiens nécessaires. Une tentative peut échouer et coûter cher.
- Quand le régime change, la narration du mois le raconte, un événement le signale, et les indicateurs en tiennent compte : power_base_support change de sens et repart d'une valeur cohérente avec le nouveau régime, civil_liberties évolue en conséquence.

Les indicateurs à suivre :
${INDICATOR_DEFINITIONS.map((definition) => `- ${definition.key} : ${definition.description}`).join('\n')}

Simulation : "${simulation.name}"
Démarrée en : ${this.formatMonth(simulation.startMonth)}${context}`;
    }

    private regimeOf(turn: SimulationTurn): RegimeKey {
        return isRegimeKey(turn.regime) ? turn.regime : DEFAULT_REGIME;
    }

    private formatIndicators(indicators: SimulationIndicators): string {
        return INDICATOR_DEFINITIONS.map((definition) => `- ${definition.description.split(' (')[0]} : ${indicators[definition.key]}`).join('\n');
    }

    /** Garde la valeur précédente pour tout indicateur absent ou non numérique dans la réponse de Claude. */
    private sanitizeIndicators(raw: unknown, previous: SimulationIndicators): SimulationIndicators {
        const values = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
        return Object.fromEntries(
            INDICATOR_DEFINITIONS.map((definition) => {
                const value = Number(values[definition.key]);
                return [definition.key, Number.isFinite(value) ? value : previous[definition.key]];
            })
        ) as SimulationIndicators;
    }

    private parseJson(text: string): any {
        const stripped = text
            .replace(/^```(?:json)?\s*/i, '')
            .replace(/\s*```$/, '')
            .trim();
        return JSON.parse(stripped);
    }

    private formatMonth(month: string): string {
        const [year, m] = month.split('-');
        const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
        return `${months[Number.parseInt(m) - 1]} ${year}`;
    }

    private monthsDiff(from: string, to: string): number {
        const [fy, fm] = from.split('-').map(Number);
        const [ty, tm] = to.split('-').map(Number);
        return (ty - fy) * 12 + (tm - fm);
    }

    static incrementMonth(month: string): string {
        const [year, m] = month.split('-').map(Number);
        const next = m === 12 ? { year: year + 1, month: 1 } : { year, month: m + 1 };
        return `${next.year}-${String(next.month).padStart(2, '0')}`;
    }
}
