/**
 * Mise en œuvre des mesures du joueur.
 *
 * Le moteur évalue d'abord la préparation de chaque mesure, puis rend un verdict. Le hasard (jet d'exécution tiré par le
 * serveur) joue, mais la préparation borne la sévérité possible du verdict : une mesure solide ne peut pas être bloquée
 * ni se retourner contre le gouvernement, une mesure improvisée échoue souvent. Le serveur fait respecter ces bornes.
 */

export const MEASURE_OUTCOMES = ['applied', 'watered_down', 'delayed', 'blocked', 'backfired'] as const;
export type MeasureOutcome = (typeof MEASURE_OUTCOMES)[number];

export const MEASURE_OUTCOME_DESCRIPTIONS: Record<MeasureOutcome, string> = {
    applied: 'appliquée pour l’essentiel comme prévu (ses effets peuvent malgré tout décevoir ou tarder)',
    watered_down: 'adoptée mais édulcorée, vidée d’une partie de sa portée, amendée ou mal appliquée',
    delayed: 'retardée : elle n’entre pas en vigueur ce mois-ci (obstacle juridique, vote reporté, administration pas prête…) et sera réexaminée le mois prochain',
    blocked: 'bloquée ou abandonnée : elle n’entre jamais en vigueur (rejet, censure juridique, veto, refus d’appliquer…)',
    backfired: 'appliquée mais contre-productive : elle produit surtout des effets pervers ou l’inverse du but recherché',
};

/** 0 = succès, 1 = difficultés, 2 = échec. */
export const OUTCOME_SEVERITY: Record<MeasureOutcome, 0 | 1 | 2> = { applied: 0, watered_down: 1, delayed: 1, blocked: 2, backfired: 2 };

export const PREPARATION_LEVELS = ['solid', 'adequate', 'fragile', 'improvised'] as const;
export type PreparationLevel = (typeof PREPARATION_LEVELS)[number];

export const PREPARATION_DESCRIPTIONS: Record<PreparationLevel, string> = {
    solid: 'solide : précise, financée, juridiquement sûre, soutenue par la base du pouvoir, préparée en amont (concertation, négociation, délai suffisant)',
    adequate: 'correcte : sérieuse mais avec une ou deux faiblesses identifiables',
    fragile: 'fragile : plusieurs faiblesses importantes (financement flou, soutiens incertains, risque juridique, calendrier trop serré…)',
    improvised: 'improvisée : vague, non financée, juridiquement douteuse, sans soutien ni préparation, ou irréaliste',
};

/**
 * Sévérité maximale du verdict selon la préparation et le jet d'exécution (1-100) : chaque palier donne la borne haute (incluse)
 * du jet et la sévérité attendue. Au-delà du dernier palier, succès.
 */
export const PREPARATION_BANDS: Record<PreparationLevel, { upTo: number; severity: 1 | 2 }[]> = {
    solid: [{ upTo: 5, severity: 1 }],
    adequate: [
        { upTo: 8, severity: 2 },
        { upTo: 30, severity: 1 },
    ],
    fragile: [
        { upTo: 25, severity: 2 },
        { upTo: 60, severity: 1 },
    ],
    improvised: [
        { upTo: 45, severity: 2 },
        { upTo: 85, severity: 1 },
    ],
};

export function expectedSeverity(preparation: PreparationLevel, roll: number): 0 | 1 | 2 {
    return PREPARATION_BANDS[preparation].find((band) => roll <= band.upTo)?.severity ?? 0;
}

/** Ramène un verdict trop sévère à la borne permise par la préparation et le jet. */
export function clampOutcome(outcome: MeasureOutcome, preparation: PreparationLevel, roll: number): MeasureOutcome {
    const max = expectedSeverity(preparation, roll);
    if (OUTCOME_SEVERITY[outcome] <= max) return outcome;
    return max === 0 ? 'applied' : 'watered_down';
}

export function isMeasureOutcome(value: unknown): value is MeasureOutcome {
    return typeof value === 'string' && (MEASURE_OUTCOMES as readonly string[]).includes(value);
}

export function isPreparationLevel(value: unknown): value is PreparationLevel {
    return typeof value === 'string' && (PREPARATION_LEVELS as readonly string[]).includes(value);
}

/** Tableau des paliers, tel qu'il est donné au moteur. */
export function describePreparationBands(): string {
    const label = (severity: 0 | 1 | 2) => ['succès (applied)', 'difficultés (watered_down ou delayed)', 'échec (blocked ou backfired)'][severity];
    return PREPARATION_LEVELS.map((level) => {
        let from = 1;
        const parts = PREPARATION_BANDS[level].map((band) => {
            const part = `${from}-${band.upTo} = ${label(band.severity)}`;
            from = band.upTo + 1;
            return part;
        });
        parts.push(`${from}-100 = ${label(0)}`);
        return `  - ${level} : ${parts.join(', ')}`;
    }).join('\n');
}
