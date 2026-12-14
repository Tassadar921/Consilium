/**
 * Indicateurs suivis par la simulation : source unique partagée par le moteur (prompt, valeurs initiales)
 * et par l'interface (format, regroupement, sens d'évolution favorable).
 * Pour ajouter un indicateur, il suffit de l'ajouter ici : les anciens tours, qui ne l'ont pas, l'affichent « — »
 * et le moteur part de sa valeur initiale.
 */

export const INDICATOR_CATEGORIES = ['politics', 'economy', 'publicFinances', 'society', 'publicServices', 'environment', 'international'] as const;
export type IndicatorCategory = (typeof INDICATOR_CATEGORIES)[number];

/** Sens favorable d'une variation, pour la couleur affichée. « neutral » : pas de jugement (choix politique, pas une performance). */
export type IndicatorDirection = 'up' | 'down' | 'neutral';

/** Mode d'affichage de la valeur. */
export type IndicatorFormat = 'percent' | 'percentInt' | 'signedPercent' | 'score' | 'index' | 'billions' | 'basisPoints' | 'thousands' | 'megatons' | 'ratio';

export type IndicatorDefinition = {
    key: string;
    category: IndicatorCategory;
    direction: IndicatorDirection;
    format: IndicatorFormat;
    /** Valeur au démarrage d'une simulation (ordre de grandeur de la France réelle). */
    initial: number;
    /** Définition donnée au moteur de simulation. */
    description: string;
    /** Affiché par défaut au-dessus de la chronique. */
    shownByDefault: boolean;
    /** Libellé et sens propres au régime en cours (voir simulation_regimes.ts). */
    regimeDependent?: boolean;
};

export const INDICATOR_DEFINITIONS = [
    // Politique
    { key: 'popularity', category: 'politics', direction: 'up', format: 'percentInt', initial: 38, shownByDefault: true, description: 'Popularité présidentielle en % (0-100)' },
    {
        key: 'power_base_support',
        category: 'politics',
        direction: 'up',
        format: 'percentInt',
        initial: 38,
        shownByDefault: true,
        regimeDependent: true,
        description:
            'Soutien de la base du pouvoir en % (0-100). Son sens dépend du régime en cours (voir « Régime politique ») ; en démocratie représentative, sous 50 %, le gouvernement est minoritaire : chaque texte se négocie et une motion de censure peut le renverser.',
    },
    {
        key: 'civil_liberties',
        category: 'politics',
        direction: 'up',
        format: 'score',
        initial: 80,
        shownByDefault: false,
        description: "Libertés publiques, 0-100 (liberté d'expression, de la presse et de réunion, indépendance de la justice, droits de l'opposition)",
    },
    {
        key: 'institutional_trust',
        category: 'politics',
        direction: 'up',
        format: 'score',
        initial: 32,
        shownByDefault: false,
        description: 'Confiance dans les institutions (parlement, justice, police, armée), 0-100',
    },
    {
        key: 'social_tension',
        category: 'politics',
        direction: 'down',
        format: 'score',
        initial: 35,
        shownByDefault: true,
        description: 'Niveau de tension sociale, 0-100 (0 = calme, 100 = crise insurrectionnelle)',
    },
    {
        key: 'security_index',
        category: 'politics',
        direction: 'up',
        format: 'score',
        initial: 62,
        shownByDefault: false,
        description: 'Indice de sécurité publique, 0-100 (criminalité, ordre public, sentiment de sécurité)',
    },

    // Économie
    { key: 'gdp_growth', category: 'economy', direction: 'up', format: 'signedPercent', initial: 1.1, shownByDefault: true, description: 'Croissance du PIB en % annualisé (ex: 1.2 = +1.2%)' },
    { key: 'inflation', category: 'economy', direction: 'down', format: 'percent', initial: 1.8, shownByDefault: true, description: "Taux d'inflation en % annualisé (ex: 2.1)" },
    {
        key: 'purchasing_power',
        category: 'economy',
        direction: 'up',
        format: 'index',
        initial: 100,
        shownByDefault: true,
        description: "Indice de pouvoir d'achat des ménages (base 100 = début simulation, ex: 98.5 = -1.5%)",
    },
    { key: 'business_confidence', category: 'economy', direction: 'up', format: 'score', initial: 48, shownByDefault: false, description: 'Indice de confiance des entreprises, 0-100' },
    { key: 'consumer_confidence', category: 'economy', direction: 'up', format: 'score', initial: 40, shownByDefault: false, description: 'Indice de confiance des ménages, 0-100' },
    {
        key: 'trade_balance',
        category: 'economy',
        direction: 'up',
        format: 'billions',
        initial: -5.2,
        shownByDefault: false,
        description: "Balance commerciale en milliards d'euros par mois (négatif = déficit)",
    },
    {
        key: 'business_failures',
        category: 'economy',
        direction: 'down',
        format: 'thousands',
        initial: 67,
        shownByDefault: false,
        description: "Défaillances d'entreprises sur les 12 derniers mois, en milliers (ex: 67 = 67 000 entreprises)",
    },

    // Finances publiques
    {
        key: 'deficit_pct_gdp',
        category: 'publicFinances',
        direction: 'down',
        format: 'percent',
        initial: 6.1,
        shownByDefault: true,
        description: 'Déficit public en % du PIB (positif = déficit, ex: 4.5)',
    },
    { key: 'debt_pct_gdp', category: 'publicFinances', direction: 'down', format: 'percent', initial: 113.5, shownByDefault: true, description: 'Dette publique en % du PIB (ex: 112.0)' },
    {
        key: 'interest_rate_10y',
        category: 'publicFinances',
        direction: 'down',
        format: 'percent',
        initial: 3.4,
        shownByDefault: false,
        description: "Taux d'emprunt de l'État à 10 ans (OAT), en % (ex: 3.4). Détermine le coût de la dette ; évolue avec les taux de la BCE et la confiance des marchés.",
    },
    {
        key: 'sovereign_spread',
        category: 'publicFinances',
        direction: 'down',
        format: 'basisPoints',
        initial: 75,
        shownByDefault: true,
        description: 'Spread OAT 10 ans / Bund allemand en points de base (ex: 75 = 0.75%). Reflète la confiance des marchés dans la solvabilité de la France.',
    },
    {
        key: 'public_spending_pct_gdp',
        category: 'publicFinances',
        direction: 'neutral',
        format: 'percent',
        initial: 57.1,
        shownByDefault: false,
        description: 'Dépenses publiques totales (État, collectivités, sécurité sociale) en % du PIB (ex: 57.1)',
    },
    {
        key: 'tax_burden_pct_gdp',
        category: 'publicFinances',
        direction: 'neutral',
        format: 'percent',
        initial: 43,
        shownByDefault: false,
        description: 'Taux de prélèvements obligatoires (impôts et cotisations sociales) en % du PIB (ex: 43.0)',
    },

    // Emploi et société
    { key: 'unemployment', category: 'society', direction: 'down', format: 'percent', initial: 7.3, shownByDefault: true, description: 'Taux de chômage en % (ex: 7.3)' },
    { key: 'youth_unemployment', category: 'society', direction: 'down', format: 'percent', initial: 18.8, shownByDefault: false, description: 'Taux de chômage des 15-24 ans en % (ex: 18.8)' },
    { key: 'employment_rate', category: 'society', direction: 'up', format: 'percent', initial: 69, shownByDefault: false, description: "Taux d'emploi des 15-64 ans en % (ex: 69.0)" },
    {
        key: 'poverty_rate',
        category: 'society',
        direction: 'down',
        format: 'percent',
        initial: 15.4,
        shownByDefault: false,
        description: 'Taux de pauvreté monétaire en % de la population (sous 60 % du revenu médian, ex: 15.4)',
    },
    {
        key: 'inequality_index',
        category: 'society',
        direction: 'up',
        format: 'score',
        initial: 42,
        shownByDefault: false,
        description: "Indice d'égalité sociale, 0-100 (0 = très inégalitaire, 100 = parfaitement égalitaire). Reflète la distribution des revenus et patrimoines.",
    },
    {
        key: 'housing_affordability',
        category: 'society',
        direction: 'up',
        format: 'score',
        initial: 35,
        shownByDefault: false,
        description: 'Accessibilité au logement, 0-100 (0 = crise sévère, rapport prix/revenus très défavorable ; 100 = logement très accessible)',
    },
    {
        key: 'fertility_rate',
        category: 'society',
        direction: 'neutral',
        format: 'ratio',
        initial: 1.59,
        shownByDefault: false,
        description: 'Indicateur conjoncturel de fécondité, en enfants par femme (ex: 1.59). Évolue très lentement.',
    },

    // Services publics
    {
        key: 'healthcare_quality',
        category: 'publicServices',
        direction: 'up',
        format: 'score',
        initial: 68,
        shownByDefault: false,
        description: 'Qualité du système de santé, 0-100 (accès aux soins, délais, qualité, déserts médicaux, personnel soignant)',
    },
    {
        key: 'education_index',
        category: 'publicServices',
        direction: 'up',
        format: 'score',
        initial: 61,
        shownByDefault: false,
        description: "Niveau de l'éducation nationale, 0-100 (résultats scolaires PISA, taux de décrochage, qualité des enseignants, accès à l'enseignement supérieur)",
    },

    // Énergie et environnement
    {
        key: 'energy_independence',
        category: 'environment',
        direction: 'up',
        format: 'percentInt',
        initial: 55,
        shownByDefault: false,
        description: 'Indépendance énergétique en % (production nationale / consommation totale), 0-100 (55 = France produit 55% de ses besoins énergétiques)',
    },
    {
        key: 'ghg_emissions',
        category: 'environment',
        direction: 'down',
        format: 'megatons',
        initial: 370,
        shownByDefault: false,
        description: 'Émissions de gaz à effet de serre de la France, en millions de tonnes équivalent CO2 par an (ex: 370)',
    },

    // International
    {
        key: 'diplomatic_influence',
        category: 'international',
        direction: 'up',
        format: 'score',
        initial: 72,
        shownByDefault: false,
        description: 'Influence diplomatique et rayonnement international de la France, 0-100 (poids dans les négociations, crédibilité, alliances)',
    },
    {
        key: 'defense_spending_pct_gdp',
        category: 'international',
        direction: 'neutral',
        format: 'percent',
        initial: 2.1,
        shownByDefault: false,
        description: 'Dépenses de défense en % du PIB (ex: 2.1 ; objectif OTAN : 2 % puis davantage)',
    },
] as const satisfies readonly IndicatorDefinition[];

export type IndicatorKey = (typeof INDICATOR_DEFINITIONS)[number]['key'];
export type SimulationIndicators = Record<IndicatorKey, number>;

export const INDICATOR_KEYS = INDICATOR_DEFINITIONS.map((definition) => definition.key) as IndicatorKey[];
export const DEFAULT_VISIBLE_INDICATORS = INDICATOR_DEFINITIONS.filter((definition) => definition.shownByDefault).map((definition) => definition.key) as IndicatorKey[];

export function initialIndicators(): SimulationIndicators {
    return Object.fromEntries(INDICATOR_DEFINITIONS.map((definition) => [definition.key, definition.initial])) as SimulationIndicators;
}
