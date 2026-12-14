/**
 * Verdict du moteur sur la mise en œuvre d'une mesure, le mois où elle devait entrer en vigueur.
 * Une mesure n'est pas un résultat : elle peut être édulcorée, retardée, bloquée ou produire l'effet inverse.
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

export function isMeasureOutcome(value: unknown): value is MeasureOutcome {
    return typeof value === 'string' && (MEASURE_OUTCOMES as readonly string[]).includes(value);
}
