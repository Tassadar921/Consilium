import { randomUUID } from 'node:crypto';
import Anthropic from '@anthropic-ai/sdk';
import env from '#start/env';
import type { SimulationIndicators, SimulationEvent, PendingEvent } from '#models/simulation_turn';
import type Simulation from '#models/simulation';
import type SimulationTurn from '#models/simulation_turn';
import type SimulationAnnouncement from '#models/simulation_announcement';

export type AdvanceMonthResult = {
    indicators: SimulationIndicators;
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

const INDICATORS_SCHEMA = {
    gdp_growth: 'Croissance du PIB en % annualisé (ex: 1.2 = +1.2%)',
    unemployment: 'Taux de chômage en % (ex: 7.3)',
    inflation: "Taux d'inflation en % annualisé (ex: 2.1)",
    purchasing_power: "Indice de pouvoir d'achat des ménages (base 100 = début simulation, ex: 98.5 = -1.5%)",
    deficit_pct_gdp: 'Déficit public en % du PIB (positif = déficit, ex: 4.5)',
    debt_pct_gdp: 'Dette publique en % du PIB (ex: 112.0)',
    sovereign_spread: 'Spread OAT 10 ans / Bund allemand en points de base (ex: 75 = 0.75%). Reflète la confiance des marchés dans la solvabilité de la France.',
    trade_balance: "Balance commerciale en milliards d'euros par mois (négatif = déficit)",
    business_confidence: 'Indice de confiance des entreprises, 0-100',
    consumer_confidence: 'Indice de confiance des ménages, 0-100',
    popularity: 'Popularité présidentielle en % (0-100)',
    institutional_trust: 'Confiance dans les institutions (parlement, justice, police, armée), 0-100',
    social_tension: 'Niveau de tension sociale, 0-100 (0 = calme, 100 = crise insurrectionnelle)',
    security_index: 'Indice de sécurité publique, 0-100 (criminalité, ordre public, sentiment de sécurité)',
    diplomatic_influence: 'Influence diplomatique et rayonnement international de la France, 0-100 (poids dans les négociations, crédibilité, alliances)',
    energy_independence: 'Indépendance énergétique en % (production nationale / consommation totale), 0-100 (55 = France produit 55% de ses besoins énergétiques)',
    inequality_index: "Indice d'égalité sociale, 0-100 (0 = très inégalitaire, 100 = parfaitement égalitaire). Reflète la distribution des revenus et patrimoines.",
    healthcare_quality: 'Qualité du système de santé, 0-100 (accès aux soins, délais, qualité, déserts médicaux, personnel soignant)',
    education_index: "Niveau de l'éducation nationale, 0-100 (résultats scolaires PISA, taux de décrochage, qualité des enseignants, accès à l'enseignement supérieur)",
    housing_affordability: 'Accessibilité au logement, 0-100 (0 = crise sévère, rapport prix/revenus très défavorable ; 100 = logement très accessible)',
};

const INITIAL_INDICATORS: SimulationIndicators = {
    gdp_growth: 1.1,
    unemployment: 7.3,
    inflation: 1.8,
    purchasing_power: 100,
    deficit_pct_gdp: 6.1,
    debt_pct_gdp: 113.5,
    sovereign_spread: 75,
    trade_balance: -5.2,
    business_confidence: 48,
    consumer_confidence: 40,
    popularity: 38,
    institutional_trust: 32,
    social_tension: 35,
    security_index: 62,
    diplomatic_influence: 72,
    energy_independence: 55,
    inequality_index: 42,
    healthcare_quality: 68,
    education_index: 61,
    housing_affordability: 35,
};

export default class SimulatorService {
    private client: Anthropic;

    constructor() {
        this.client = new Anthropic({ apiKey: env.get('ANTHROPIC_API_KEY') });
    }

    getInitialIndicators(): SimulationIndicators {
        return { ...INITIAL_INDICATORS };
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
        const indicatorsDescription = this.formatIndicators(currentTurn.indicators);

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
  "indicators": {
    "gdp_growth": <nombre, croissance annualisée en %>,
    "unemployment": <nombre, taux de chômage en %>,
    "inflation": <nombre, taux annualisé en %>,
    "purchasing_power": <nombre, indice base 100>,
    "deficit_pct_gdp": <nombre, % du PIB, positif = déficit>,
    "debt_pct_gdp": <nombre, % du PIB>,
    "sovereign_spread": <nombre, points de base OAT/Bund>,
    "trade_balance": <nombre, milliards €/mois>,
    "business_confidence": <nombre 0-100>,
    "consumer_confidence": <nombre 0-100>,
    "popularity": <nombre 0-100>,
    "institutional_trust": <nombre 0-100>,
    "social_tension": <nombre 0-100>,
    "security_index": <nombre 0-100>,
    "diplomatic_influence": <nombre 0-100>,
    "energy_independence": <nombre 0-100>,
    "inequality_index": <nombre 0-100>,
    "healthcare_quality": <nombre 0-100>,
    "education_index": <nombre 0-100>,
    "housing_affordability": <nombre 0-100>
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
            indicators: currentTurn.indicators,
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
            indicators: parsed.indicators,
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

        const pendingMeasures = announcements.filter((a) => a.status === 'pending');
        const pendingText = pendingMeasures.length ? `\n\n## Mesures en attente d'application (mois en cours)\n${pendingMeasures.map((a) => `- ${a.text.substring(0, 1000).trim()}`).join('\n')}` : '';

        const turnsText = turns
            .map((t) => {
                const monthAnnouncements = announcements.filter((a) => a.announcedAtMonth === t.month);
                const announcementsText = monthAnnouncements.length ? `\nMesures annoncées :\n${monthAnnouncements.map((a) => `  • ${a.text.substring(0, 600).trim()}`).join('\n')}` : '';
                return `### ${this.formatMonth(t.month)}\nIndicateurs : ${this.formatIndicatorsShort(t.indicators)}\nChronique : ${t.narrative}${announcementsText}`;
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
Mois actuel : ${this.formatMonth(simulation.currentMonth)}${context}${pendingText}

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
            `Tension ${indicators.social_tension.toFixed(0)}/100`,
        ].join(' | ');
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

Les indicateurs à suivre :
${Object.entries(INDICATORS_SCHEMA)
    .map(([k, v]) => `- ${k} : ${v}`)
    .join('\n')}

Simulation : "${simulation.name}"
Démarrée en : ${this.formatMonth(simulation.startMonth)}${context}`;
    }

    private formatIndicators(indicators: SimulationIndicators): string {
        return Object.entries(indicators)
            .map(([k, v]) => {
                const desc = INDICATORS_SCHEMA[k as keyof typeof INDICATORS_SCHEMA];
                return `- ${desc.split(' (')[0]} : ${v}`;
            })
            .join('\n');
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
