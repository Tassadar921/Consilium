/**
 * Régimes politiques que peut connaître une simulation. Le régime fait partie de l'état de la partie : Claude peut le faire
 * évoluer (coup d'État, révolution, réforme constitutionnelle…) et les mécaniques du jeu en dépendent.
 *
 * Un pays peut combiner plusieurs régimes (monarchie constitutionnelle et démocratie représentative, théocratie doublée
 * d'élections encadrées, junte qui gouverne à titre provisoire…) : l'état d'un mois est une liste de 1 à MAX_COMBINED_REGIMES
 * régimes, le premier étant le régime dominant.
 */

export const REGIME_KEYS = [
    'representative_democracy',
    'direct_democracy',
    'illiberal_democracy',
    'constitutional_monarchy',
    'absolute_monarchy',
    'dictatorship',
    'military_junta',
    'one_party_state',
    'theocracy',
    'technocracy',
    'oligarchy',
    'provisional_government',
] as const;
export type RegimeKey = (typeof REGIME_KEYS)[number];

export const MAX_COMBINED_REGIMES = 3;
export const DEFAULT_REGIMES: RegimeKey[] = ['representative_democracy'];

export type RegimeDefinition = {
    /** Nom donné au moteur de simulation. */
    name: string;
    /** Ce qui donne et retire le pouvoir, et les mécanismes propres à ce régime. */
    legitimacy: string;
    /** Sens de l'indicateur power_base_support dans ce régime. */
    powerBase: string;
    /** Manière dont le Conseiller s'adresse au dirigeant. */
    leaderTitle: string;
};

export const REGIME_DEFINITIONS: Record<RegimeKey, RegimeDefinition> = {
    representative_democracy: {
        name: 'Démocratie représentative',
        legitimacy:
            "Le pouvoir vient d'élections libres. Le gouvernement doit disposer d'une majorité à l'Assemblée nationale pour faire voter ses textes, peut être renversé par une motion de censure et remet son mandat en jeu aux élections. Justice, presse et opposition sont des contre-pouvoirs.",
        powerBase: "part des députés de l'Assemblée nationale qui soutiennent le gouvernement",
        leaderTitle: 'Monsieur le Président',
    },
    direct_democracy: {
        name: 'Démocratie directe',
        legitimacy:
            'Le pouvoir vient des votes citoyens. Les grandes décisions passent par référendum, les citoyens proposent des lois par initiative populaire et peuvent révoquer les dirigeants. Le gouvernement exécute et propose, mais le peuple tranche.',
        powerBase: 'adhésion des citoyens aux propositions du gouvernement lors des votes',
        leaderTitle: 'Monsieur le Président du Conseil exécutif',
    },
    illiberal_democracy: {
        name: 'Démocratie illibérale',
        legitimacy:
            "Des élections ont toujours lieu, mais le pouvoir en fausse le jeu : médias sous influence, justice affaiblie, opposition entravée, découpage électoral favorable. Le dirigeant se réclame du peuple contre les contre-pouvoirs ; il peut encore perdre une élection ou être débordé par la rue, et l'Union européenne peut le sanctionner.",
        powerBase: 'solidité de la majorité acquise au dirigeant (parlement, médias, administration)',
        leaderTitle: 'Monsieur le Président',
    },
    constitutional_monarchy: {
        name: 'Monarchie constitutionnelle',
        legitimacy:
            "Un monarque héréditaire incarne l'État et la continuité, mais son rôle est encadré par une Constitution. Il peut garder des prérogatives (nomination, dissolution, arbitrage) ou être purement symbolique selon la combinaison avec d'autres régimes. La popularité de la Couronne et la légitimité dynastique comptent.",
        powerBase: "soutien au gouvernement des institutions qui l'encadrent (Couronne et Parlement)",
        leaderTitle: 'Monsieur le Premier ministre',
    },
    absolute_monarchy: {
        name: 'Monarchie absolue',
        legitimacy:
            "Le monarque concentre les pouvoirs par droit héréditaire ou divin et gouverne par ordonnances. Il s'appuie sur la cour, la noblesse ou les grandes familles et sur l'armée. Il tombe par une révolution, une crise de succession ou une révolte de la cour.",
        powerBase: 'fidélité de la cour, des grandes familles et de l’armée envers le monarque',
        leaderTitle: 'Sire',
    },
    dictatorship: {
        name: 'Dictature',
        legitimacy:
            "Le pouvoir est concentré entre les mains d'un dirigeant qui gouverne par décret, sans élection libre ni contre-pouvoir réel. Il tient par la peur, la propagande et la loyauté de l'armée, de la police et des élites ; il tombe par un coup d'État, une insurrection ou l'effondrement de ses soutiens.",
        powerBase: "loyauté de l'armée, des forces de sécurité et des élites envers le dirigeant",
        leaderTitle: 'Monsieur le Président',
    },
    military_junta: {
        name: 'Junte militaire',
        legitimacy:
            "Un collège d'officiers a pris le pouvoir et gouverne au nom de l'ordre ou du salut national, sous état d'urgence. Les décisions se prennent entre généraux, dont les rivalités peuvent provoquer un contre-coup d'État. La junte promet souvent un retour au pouvoir civil qu'elle repousse.",
        powerBase: "cohésion de l'état-major et loyauté des corps d'armée envers la junte",
        leaderTitle: 'Mon Général',
    },
    one_party_state: {
        name: 'Régime de parti unique',
        legitimacy:
            "Un parti unique encadre l'État et la société selon son idéologie : organes du parti, comité central, syndicats et organisations de jeunesse officiels, planification. Le dirigeant tient tant qu'il garde la majorité au sein des instances du parti ; il tombe par une purge, une scission ou un soulèvement.",
        powerBase: 'soutien des instances dirigeantes du parti au dirigeant',
        leaderTitle: 'Camarade Secrétaire général',
    },
    theocracy: {
        name: 'Théocratie',
        legitimacy:
            "Le pouvoir se fonde sur une autorité religieuse : les lois doivent être conformes à la doctrine, et le clergé valide, oriente ou bloque les décisions. Le dirigeant tombe s'il perd la caution des autorités religieuses ou face à une révolte des fidèles comme des laïcs.",
        powerBase: 'soutien des autorités religieuses au dirigeant',
        leaderTitle: 'Votre Éminence',
    },
    technocracy: {
        name: 'Technocratie',
        legitimacy:
            "Le pays est gouverné par des experts nommés pour leur compétence (économistes, hauts fonctionnaires, scientifiques), souvent sous la pression d'une crise ou des créanciers. Les décisions se justifient par les chiffres plus que par le vote ; la légitimité dépend des résultats et s'use vite si la population se sent dépossédée.",
        powerBase: 'confiance des corps d’experts, des créanciers et des institutions européennes dans le gouvernement',
        leaderTitle: 'Monsieur le Président du Conseil',
    },
    oligarchy: {
        name: 'Oligarchie',
        legitimacy:
            "Un petit cercle de grandes fortunes, d'industriels et de détenteurs de médias contrôle de fait les décisions, derrière ou à la place des institutions officielles. Le dirigeant gouverne tant qu'il sert leurs intérêts ; il tombe si ces cercles le lâchent ou si la colère populaire contre eux éclate.",
        powerBase: 'soutien des grandes fortunes et des milieux d’affaires au dirigeant',
        leaderTitle: 'Monsieur le Président',
    },
    provisional_government: {
        name: 'Gouvernement provisoire',
        legitimacy:
            "Après l'effondrement de l'ordre précédent (révolution, guerre, coup d'État), un gouvernement de transition exerce le pouvoir sans cadre constitutionnel stable. Il doit rétablir l'ordre, organiser la suite (assemblée constituante, élections, référendum) et contenir les factions qui veulent s'emparer du pouvoir. Il ne peut pas durer indéfiniment sans perdre sa légitimité.",
        powerBase: 'soutien des forces qui ont porté la transition (partis, armée, mouvements, rue)',
        leaderTitle: 'Monsieur le Président du gouvernement provisoire',
    },
};

export function isRegimeKey(value: unknown): value is RegimeKey {
    return typeof value === 'string' && (REGIME_KEYS as readonly string[]).includes(value);
}

/** Liste valide, dédoublonnée et plafonnée ; null si rien n'est exploitable. */
export function normalizeRegimes(value: unknown): RegimeKey[] | null {
    const list = Array.isArray(value) ? value : [value];
    const regimes = [...new Set(list.filter(isRegimeKey))].slice(0, MAX_COMBINED_REGIMES);
    return regimes.length ? regimes : null;
}
