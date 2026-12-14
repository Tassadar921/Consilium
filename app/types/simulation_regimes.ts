/**
 * Régimes politiques que peut connaître une simulation. Le régime fait partie de l'état de la partie : Claude peut le faire
 * changer (coup d'État, révolution, réforme constitutionnelle…) et les mécaniques du jeu en dépendent.
 */

export const REGIME_KEYS = ['representative_democracy', 'direct_democracy', 'dictatorship', 'theocracy'] as const;
export type RegimeKey = (typeof REGIME_KEYS)[number];

export const DEFAULT_REGIME: RegimeKey = 'representative_democracy';

export type RegimeDefinition = {
    /** Nom donné au moteur de simulation. */
    name: string;
    /** Ce qui donne et retire le pouvoir dans ce régime. */
    legitimacy: string;
    /** Sens de l'indicateur power_base_support dans ce régime. */
    powerBase: string;
};

export const REGIME_DEFINITIONS: Record<RegimeKey, RegimeDefinition> = {
    representative_democracy: {
        name: 'Démocratie représentative',
        legitimacy:
            "Le pouvoir vient des élections. Le gouvernement doit disposer d'une majorité à l'Assemblée nationale pour faire voter ses textes, peut être renversé par une motion de censure et remet son mandat en jeu aux élections. Justice, presse et opposition sont des contre-pouvoirs.",
        powerBase: "part des députés de l'Assemblée nationale qui soutiennent le gouvernement",
    },
    direct_democracy: {
        name: 'Démocratie directe',
        legitimacy:
            'Le pouvoir vient des votes citoyens. Les grandes décisions passent par référendum, les citoyens peuvent proposer des lois par initiative populaire et révoquer les dirigeants. Le gouvernement exécute et propose, mais le peuple tranche.',
        powerBase: 'adhésion des citoyens aux propositions du gouvernement lors des votes',
    },
    dictatorship: {
        name: 'Dictature',
        legitimacy:
            "Le pouvoir est concentré entre les mains du dirigeant, qui gouverne par décret, sans élection libre ni contre-pouvoir réel. Il tient par la loyauté de l'armée, de la police et des élites ; il tombe par un coup d'État, une insurrection ou l'effondrement de ses soutiens.",
        powerBase: "loyauté de l'armée, des forces de sécurité et des élites envers le dirigeant",
    },
    theocracy: {
        name: 'Théocratie',
        legitimacy:
            "Le pouvoir se fonde sur une autorité religieuse : les lois doivent être conformes à la doctrine, et le clergé valide, oriente ou bloque les décisions. Le dirigeant tombe s'il perd la caution des autorités religieuses ou face à une révolte des fidèles comme des laïcs.",
        powerBase: 'soutien des autorités religieuses au dirigeant',
    },
};

export function isRegimeKey(value: unknown): value is RegimeKey {
    return typeof value === 'string' && (REGIME_KEYS as readonly string[]).includes(value);
}
