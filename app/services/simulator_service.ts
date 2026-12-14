import { randomUUID } from 'node:crypto';
import Anthropic from '@anthropic-ai/sdk';
import env from '#start/env';
import type { SimulationIndicators, SimulationEvent, PendingEvent } from '#models/simulation_turn';
import { INDICATOR_DEFINITIONS, initialIndicators } from '#types/simulation_indicators';
import {
    MEASURE_OUTCOMES,
    MEASURE_OUTCOME_DESCRIPTIONS,
    PREPARATION_DESCRIPTIONS,
    PREPARATION_LEVELS,
    clampOutcome,
    describePreparationBands,
    isMeasureOutcome,
    isPreparationLevel,
    type MeasureOutcome,
    type PreparationLevel,
} from '#types/measure_outcomes';
import { randomInt } from 'node:crypto';
import { DEFAULT_REGIMES, MAX_COMBINED_REGIMES, REGIME_DEFINITIONS, REGIME_KEYS, normalizeRegimes, type RegimeKey } from '#types/simulation_regimes';
import type Simulation from '#models/simulation';
import type SimulationTurn from '#models/simulation_turn';
import type SimulationAnnouncement from '#models/simulation_announcement';

export type MeasureVerdict = {
    announcementId: string;
    preparation: PreparationLevel;
    preparationReason: string | null;
    outcome: MeasureOutcome;
    summary: string | null;
    /** Verdict de Claude ramené à la borne permise par la préparation et le jet. */
    clamped: boolean;
};

export type AdvanceMonthResult = {
    indicators: SimulationIndicators;
    /** Verdict de chaque mesure qui devait entrer en vigueur ce mois-ci. */
    measureVerdicts: MeasureVerdict[];
    regimes: RegimeKey[];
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
        const currentRegimes = this.regimesOf(currentTurn);
        const indicatorsDescription = this.formatIndicators(this.withAllIndicators(currentTurn.indicators));

        const pending = allAnnouncements.filter((a) => a.status === 'pending');
        const processed = allAnnouncements.filter((a) => a.status === 'processed');
        const duePending = pending.filter((a) => !a.effectiveMonth || a.effectiveMonth <= nextMonth);
        const scheduledPending = pending.filter((a) => a.effectiveMonth && a.effectiveMonth > nextMonth);
        // Tirés par le serveur et non par Claude : le hasard ne penche ni pour ni contre le joueur.
        const executionRolls = duePending.map(() => randomInt(1, 101));
        const conjunctureRoll = randomInt(1, 101);

        const inForce = processed.filter((a) => a.outcome !== 'blocked');
        const blocked = processed.filter((a) => a.outcome === 'blocked');
        const processedText = [
            inForce.length > 0
                ? `\nRéformes en vigueur (appliquées lors des mois précédents, avec le verdict rendu sur leur mise en œuvre) :\n${inForce
                      .map((a, i) => {
                          const since = a.outcomeMonth ?? a.effectiveMonth ?? a.announcedAtMonth;
                          const verdict = a.outcome && a.outcome !== 'applied' ? ` [${a.outcome} : ${a.outcomeSummary ?? MEASURE_OUTCOME_DESCRIPTIONS[a.outcome]}]` : '';
                          return `${i + 1}. [en vigueur depuis ${this.formatMonth(since)}, ${this.monthsDiff(since, nextMonth)} mois d'application]${verdict} ${a.text.substring(0, 800).trim()}`;
                      })
                      .join('\n')}`
                : '',
            blocked.length > 0
                ? `\nMesures bloquées ou abandonnées (aucun effet juridique, mais leur échec pèse sur la crédibilité du pouvoir) :\n${blocked
                      .map((a) => `- [${this.formatMonth(a.outcomeMonth ?? a.announcedAtMonth)}] ${a.text.substring(0, 300).trim()}${a.outcomeSummary ? ` — ${a.outcomeSummary}` : ''}`)
                      .join('\n')}`
                : '',
        ].join('');

        const activeAnnouncementsText =
            duePending.length > 0
                ? `\nMesures qui doivent entrer en vigueur ce mois-ci (rends un verdict pour chacune dans "measureOutcomes", en tenant compte de son jet d'exécution) :\n${duePending
                      .map((a, i) => {
                          const prefix =
                              a.outcome === 'delayed'
                                  ? `[retardée en ${this.formatMonth(a.outcomeMonth ?? a.announcedAtMonth)}${a.outcomeSummary ? ` : ${a.outcomeSummary}` : ''} ; second examen, nouveau report impossible : verdict définitif] `
                                  : a.effectiveMonth && a.announcedAtMonth !== a.effectiveMonth
                                    ? `[annoncée en ${this.formatMonth(a.announcedAtMonth)}, doit prendre effet ce mois] `
                                    : '';
                          return `${i + 1}. [jet d'exécution : ${executionRolls[i]}/100] ${prefix}${a.text.substring(0, 800).trim()}`;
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
${this.describeRegimes(currentRegimes)}
${indicatorsDescription}
${processedText}
${activeAnnouncementsText}
${scheduledText}
${previousEventsText}
${recentHistory}
${eventHistoryText}

Jet de conjoncture extérieure du mois : ${conjunctureRoll}/100.

Simule l'évolution de la France pour le mois de ${this.formatMonth(nextMonth)}. Tiens compte :
- Des effets progressifs et cumulatifs de chaque mesure (certaines mettent du temps à produire leurs effets)
- Des obstacles à leur mise en œuvre et de leurs effets pervers, sans complaisance envers le gouvernement
- De la conjoncture économique européenne et mondiale, et du jet de conjoncture
- Des dynamiques politiques et sociales internes, dont l'usure du pouvoir

Réponds UNIQUEMENT avec un objet JSON valide, sans markdown, sans texte avant ou après :
{
  "measureOutcomes": [
    { "measure": <numéro de la mesure dans la liste ci-dessus>, "preparation": "${PREPARATION_LEVELS.join('|')}", "preparationReason": "Points forts et lacunes de sa préparation, en 1 phrase (évalués avant de regarder le jet)", "outcome": "${MEASURE_OUTCOMES.join('|')}", "summary": "Ce qui s'est passé pour cette mesure, en 1 phrase concrète (qui a bloqué, ce qui a été retiré, quel effet pervers…)" }
  ],
  "narrative": "Narration journalistique du mois : ce qui s'est passé, les tensions, le sort réel des mesures et leurs premiers effets visibles, l'ambiance politique et sociale (4-6 paragraphes)",
  "regimes": <régime(s) en vigueur à la fin du mois : tableau de 1 à ${MAX_COMBINED_REGIMES} clés parmi ${REGIME_KEYS.join(', ')}, le régime dominant en premier ; identique à aujourd'hui (${JSON.stringify(currentRegimes)}) sauf évolution du régime>,
  "indicators": {
${INDICATOR_DEFINITIONS.map((definition) => `    "${definition.key}": <nombre>`).join(',\n')}
  },
  "events": [
    {
      "title": "Titre court de l'événement",
      "description": "Description en 1-2 phrases",
      "type": "economic|political|social|international|environmental"
    }
  ],
  "pendingEvents": []
}

Le tableau measureOutcomes contient exactement un élément par mesure qui devait entrer en vigueur ce mois-ci (vide s'il n'y en a aucune). Rédige measureOutcomes et la narration avant de fixer les indicateurs, qui doivent en découler.
Les events doivent être entre 0 et 4, seulement s'il se passe quelque chose de notable. Aucun ne doit reprendre un événement déjà listé dans "Événements déjà survenus" ci-dessus, ni relancer à l'identique une situation déjà résolue.
Le tableau pendingEvents est vide la plupart du temps (0 élément). Il contient normalement 0 ou 1 élément ; 2 éléments simultanés doivent rester rares et seulement si le contexte le justifie clairement (crises multiples et indépendantes). Chaque élément a la forme { "title": "...", "description": "...", "type": "economic|political|social|international|environmental", "advisorBrief": "Conseil du Conseiller d'État en 1-2 phrases max" }.`;

        const aiContext = {
            systemPrompt,
            userPrompt,
            currentMonth: currentTurn.month,
            nextMonth,
            indicators: this.withAllIndicators(currentTurn.indicators),
            regimes: currentRegimes,
            executionRolls,
            conjunctureRoll,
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
            // Valeur inexploitable : le régime ne change pas. Accepte aussi un régime seul, au singulier.
            regimes: normalizeRegimes(parsed.regimes ?? parsed.regime) ?? currentRegimes,
            measureVerdicts: this.parseMeasureVerdicts(parsed.measureOutcomes, duePending, executionRolls),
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
        const currentRegimes = turns.length ? this.regimesOf(turns[turns.length - 1]) : DEFAULT_REGIMES;
        const leaderTitle = REGIME_DEFINITIONS[currentRegimes[0]].leaderTitle;

        const pendingMeasures = announcements.filter((a) => a.status === 'pending');
        const pendingText = pendingMeasures.length ? `\n\n## Mesures en attente d'application (mois en cours)\n${pendingMeasures.map((a) => `- ${a.text.substring(0, 1000).trim()}`).join('\n')}` : '';

        const turnsText = turns
            .map((t, index) => {
                const regimes = this.regimesOf(t);
                const regimeChange = index > 0 && !this.sameRegimes(regimes, this.regimesOf(turns[index - 1])) ? `\nÉvolution du régime : ${this.regimeNames(regimes)}` : '';
                const monthAnnouncements = announcements.filter((a) => a.announcedAtMonth === t.month);
                const announcementsText = monthAnnouncements.length
                    ? `\nMesures annoncées :\n${monthAnnouncements.map((a) => `  • ${a.text.substring(0, 600).trim()}${a.outcome ? ` [${a.outcome}${a.outcomeSummary ? ` : ${a.outcomeSummary}` : ''}]` : ''}`).join('\n')}`
                    : '';
                return `### ${this.formatMonth(t.month)}${regimeChange}\nIndicateurs : ${this.formatIndicatorsShort(t.indicators)}\nChronique : ${t.narrative}${announcementsText}`;
            })
            .join('\n\n');

        return `Tu es le Conseiller d'État personnel du dirigeant dans cette simulation de gouvernance de la France. Tu as accès à l'intégralité de l'historique de la simulation.

Ton rôle :
- Analyser objectivement la situation politique, économique et sociale
- Conseiller sur les prochaines décisions et priorités
- Répondre aux questions sur des dossiers spécifiques
- Anticiper les risques, identifier les opportunités
- Être honnête, y compris critique, sur les effets des décisions passées
- Aider à bien préparer les mesures, car une mesure bien préparée résiste aux aléas et une mesure improvisée échoue souvent : précision, financement, base juridique, soutiens à rallier, concertation ou négociation préalable, délai d'entrée en vigueur réaliste, capacité de l'administration

Tu parles directement au dirigeant, en français, avec un ton professionnel et direct, et tu t'adresses à lui comme le veut le régime en cours (« ${leaderTitle} »). Tes conseils tiennent compte des règles et des risques propres à ce régime. Tu peux proposer des mesures concrètes et chiffrées.

Contrainte impérative : tes réponses doivent tenir en 2 000 tokens maximum. Sois concis et dense : priorise les informations essentielles, évite les introductions et conclusions superflues, va droit au but.

---
Simulation : "${simulation.name}"
Démarrée en : ${this.formatMonth(simulation.startMonth)}
Mois actuel : ${this.formatMonth(simulation.currentMonth)}
${this.describeRegimes(currentRegimes)}${context}${pendingText}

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

Le réel résiste (règle impérative) :
Tu n'es pas au service du joueur et tu ne valides pas ses choix : tu simules un pays qui réagit. Le joueur doit sentir qu'il gouverne contre la complexité, pas qu'il coche des cases. Sans complaisance :
- Une annonce n'est pas un résultat. Les objectifs chiffrés que le joueur s'assigne (« ramener le chômage à 5 % ») sont des intentions, jamais des faits ; une mesure mal financée, floue ou irréaliste échoue ou coûte plus cher que prévu.
- Toute mesure rencontre des obstacles adaptés au régime en cours : vote au Parlement et amendements, recours devant le Conseil constitutionnel ou la justice européenne, droit de l'Union, syndicats et grèves, lobbies, collectivités locales, administration lente ou réticente, capacité budgétaire, marchés financiers ; en régime autoritaire, élites, appareil sécuritaire, sabotage, fuite des capitaux, sanctions internationales.
- Chaque mesure reçoit un verdict (une mesure ne peut être retardée qu'une fois) : ${MEASURE_OUTCOMES.map((outcome) => `${outcome} (${MEASURE_OUTCOME_DESCRIPTIONS[outcome]})`).join(' ; ')}.
- La préparation compte plus que la chance. Évalue d'abord, honnêtement et sans regarder le jet, la préparation de chaque mesure : ${PREPARATION_LEVELS.map((level) => PREPARATION_DESCRIPTIONS[level]).join(' ; ')}. Critères : précision et réalisme, financement, base juridique, soutien de la base du pouvoir et des acteurs concernés à cette mesure, travail préparatoire visible dans l'historique (concertation, négociation, mesures préalables, conseils du Conseiller suivis), délai laissé avant l'entrée en vigueur, capacité de l'administration, cohérence avec la conjoncture. Une simple intention ou une mesure annoncée sans moyens n'est jamais solid.
- Puis applique le jet d'exécution de la mesure (1 à 100, tiré au hasard par le jeu) selon sa préparation :
${describePreparationBands()}
  Le jeu refuse tout verdict plus sévère que ce tableau : une mesure bien préparée ne peut pas être ruinée par la malchance. Dans la tranche « difficultés » d'une mesure solid, la difficulté reste mineure (court report ou ajustement à la marge).
- Même appliquée, une mesure produit des effets mitigés : délais réalistes (des mois pour une mesure fiscale, des années pour une réforme structurelle), effets pervers, contournements, perdants qui se mobilisent, coût budgétaire réel. Une mesure populaire peut être inefficace, une mesure efficace impopulaire.
- Les ressources du pouvoir sont limitées : multiplier les réformes le même mois disperse le capital politique et la capacité administrative, et augmente les risques d'échec et de contestation.
- L'usure du pouvoir est réelle : hors succès marquant ou réflexe d'union nationale, la popularité tend à s'éroder avec le temps, et l'opposition, la presse et la rue cherchent les failles.
- Le monde ne s'arrête pas pour la France. Le jet de conjoncture extérieure du mois (1 à 100) colore l'environnement international : 1-20 = vents contraires (ralentissement chez les partenaires, choc énergétique, tension sur les taux…), 21-80 = conjoncture ordinaire, 81-100 = vents porteurs. Une bonne politique peut être annulée par une mauvaise conjoncture, et l'inverse.
- Il n'existe pas de mois où tout s'améliore : chaque gain se paie quelque part (dette, inflation, tension sociale, relations extérieures…).

Événements imprévus :
De ta propre initiative, environ 1 mois sur 3, introduis un événement inattendu indépendant des décisions du gouvernement. Cet événement doit émerger naturellement du contexte de la simulation : l'état des indicateurs, la période de l'année, la conjoncture internationale fictive, les tensions latentes identifiables dans l'historique. Il peut être positif ou négatif, de toute nature (économique, social, climatique, politique, international, technologique, culturel...). Il doit être spécifique et incarné — pas un événement générique, mais quelque chose qui s'inscrit dans la réalité de cette simulation particulière.

Non-répétition (règle impérative) : le message utilisateur te fournit la liste des événements déjà survenus dans cette simulation. N'en réintroduis jamais un à l'identique ou quasi-identique, et ne relance pas une situation déjà résolue (grève, crise, tension diplomatique...) sans un développement narratif clairement nouveau qui justifie sa réapparition. Chaque événement doit faire progresser l'histoire de la simulation, pas la boucler sur elle-même.

Diversité de la conjoncture internationale : assure-toi qu'une part régulière des événements (environ 1 sur 3 en moyenne sur la durée de la simulation) relève de l'actualité internationale, sous des formes variées et non répétitives, par exemple : sommet international (G7, G20, Conseil européen, COP, sommet bilatéral), conflit armé ou guerre à l'étranger et ses répercussions sur la France (énergie, réfugiés, marchés, alliances militaires), visite diplomatique (chef d'État ou de gouvernement étranger en France, ou déplacement du gouvernement français à l'étranger), reconfiguration politique majeure dans un autre pays (chute de gouvernement, coup d'État, changement de régime, crise constitutionnelle), élection dans un pays dont le résultat affecte les intérêts français (Union européenne, États-Unis, pays producteurs d'énergie, partenaires commerciaux ou militaires majeurs), tensions ou accords commerciaux, sanctions internationales, crise financière ou monétaire étrangère, négociation ou rupture d'alliance. Varie les pays, les formes et les enjeux d'un événement à l'autre.

Événements nécessitant une réponse du joueur (pendingEvents) :
Environ 1 mois sur 3, si un événement significatif (imprévu ou découlant du contexte) justifie une décision gouvernementale directe, ajoute un élément au tableau "pendingEvents". Un événement de ce type représente un défi ou une opportunité qui appelle une réponse concrète du dirigeant. Il peut ou non coïncider avec un événement déjà dans la liste "events". Le champ "advisorBrief" doit être une recommandation directe du Conseiller d'État en 1-2 phrases maximum : ce qu'il suggère de faire et pourquoi, de façon dense et professionnelle. Les mois sans situation particulière retournent un tableau vide. Il est possible, rarement, d'avoir deux pendingEvents indépendants le même mois si le contexte le justifie clairement (deux crises distinctes qui se chevauchent) — ce doit rester l'exception.

Régime politique :
La France n'est pas figée dans ses institutions actuelles : le régime fait partie de l'état de la simulation et peut évoluer. Régimes possibles :
${REGIME_KEYS.map((key) => `- ${key} (${REGIME_DEFINITIONS[key].name}) : ${REGIME_DEFINITIONS[key].legitimacy} L'indicateur power_base_support y mesure le ${REGIME_DEFINITIONS[key].powerBase}.`).join('\n')}
Combinaisons : le régime d'un mois est une liste de 1 à ${MAX_COMBINED_REGIMES} régimes, le régime dominant en premier. Combine quand la réalité l'exige : monarchie constitutionnelle et démocratie représentative, théocratie doublée d'élections encadrées, junte militaire faisant office de gouvernement provisoire, démocratie illibérale sous influence oligarchique, technocratie nommée au sein d'une démocratie représentative… Les mécanismes de chaque composante s'appliquent, celles du régime dominant priment en cas de conflit, et power_base_support mesure d'abord le soutien du pilier du régime dominant. N'ajoute pas de composante décorative : chacune doit peser sur la façon dont le pouvoir s'exerce.
Règles :
- Les mécanismes que tu simules respectent le régime en cours : pas de motion de censure ni d'élection libre en dictature, pas de passage en force contre le Parlement en démocratie représentative sans conséquences, référendums en démocratie directe, purges au sein du parti unique, rivalités entre généraux dans une junte, etc.
- Un changement de régime est rare et doit être crédible : coup d'État, révolution, réforme constitutionnelle adoptée, référendum, crise de succession, mise sous tutelle par les créanciers, ou décision du dirigeant (dissoudre durablement le Parlement, suspendre la Constitution, gouverner par décret…) qui trouve ou non les soutiens nécessaires. Une tentative peut échouer et coûter cher. Une dérive progressive (ajout ou retrait d'une composante, inversion du régime dominant) est plus fréquente qu'une rupture totale.
- Quand le régime évolue, la narration du mois le raconte, un événement le signale, et les indicateurs en tiennent compte : power_base_support change de sens et repart d'une valeur cohérente avec le nouveau régime, civil_liberties, institutional_trust, diplomatic_influence et les marchés réagissent.
- Les acteurs, les institutions et le vocabulaire de la narration suivent le régime (pas d'Assemblée nationale si elle a été dissoute, conseil militaire, comité central, autorités religieuses…).

Les indicateurs à suivre :
${INDICATOR_DEFINITIONS.map((definition) => `- ${definition.key} : ${definition.description}`).join('\n')}

Simulation : "${simulation.name}"
Démarrée en : ${this.formatMonth(simulation.startMonth)}${context}`;
    }

    /** Un verdict par mesure due ; une mesure oubliée par Claude est considérée comme appliquée. */
    /** Un verdict par mesure due ; une mesure oubliée par Claude est considérée comme appliquée, avec une préparation correcte. */
    private parseMeasureVerdicts(raw: unknown, duePending: SimulationAnnouncement[], rolls: number[]): MeasureVerdict[] {
        const items = Array.isArray(raw) ? raw : [];
        const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim().substring(0, 500) : null);
        return duePending.map((announcement, index) => {
            const item = items.find((candidate) => Number(candidate?.measure) === index + 1) as
                | { preparation?: unknown; preparationReason?: unknown; outcome?: unknown; summary?: unknown }
                | undefined;
            const preparation = isPreparationLevel(item?.preparation) ? item.preparation : 'adequate';
            let outcome: MeasureOutcome = isMeasureOutcome(item?.outcome) ? item.outcome : 'applied';
            // Un seul report possible : une mesure déjà retardée et de nouveau reportée est abandonnée.
            if (outcome === 'delayed' && announcement.outcome === 'delayed') outcome = 'blocked';
            const bounded = clampOutcome(outcome, preparation, rolls[index]);
            const clamped = bounded !== outcome;
            return {
                announcementId: announcement.id,
                preparation,
                preparationReason: text(item?.preparationReason),
                outcome: bounded,
                // L'explication de Claude décrivait un verdict plus sévère : elle ne correspond plus.
                summary: clamped ? null : text(item?.summary),
                clamped,
            };
        });
    }

    private regimesOf(turn: SimulationTurn): RegimeKey[] {
        return normalizeRegimes(turn.regimes) ?? DEFAULT_REGIMES;
    }

    private sameRegimes(a: RegimeKey[], b: RegimeKey[]): boolean {
        return a.length === b.length && a.every((regime, index) => regime === b[index]);
    }

    private regimeNames(regimes: RegimeKey[]): string {
        return regimes.map((key) => REGIME_DEFINITIONS[key].name).join(' + ');
    }

    private describeRegimes(regimes: RegimeKey[]): string {
        const [dominant, ...others] = regimes;
        const lines = [`Régime politique : ${this.regimeNames(regimes)} (${JSON.stringify(regimes)}).`];
        lines.push(`- Régime dominant, ${REGIME_DEFINITIONS[dominant].name} : ${REGIME_DEFINITIONS[dominant].legitimacy}`);
        for (const key of others) lines.push(`- Composante, ${REGIME_DEFINITIONS[key].name} : ${REGIME_DEFINITIONS[key].legitimacy}`);
        lines.push(`L'indicateur « soutien de la base du pouvoir » mesure ici le ${REGIME_DEFINITIONS[dominant].powerBase}.`);
        return lines.join('\n');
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
