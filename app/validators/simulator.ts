import vine from '@vinejs/vine';
import { INDICATOR_KEYS } from '#types/simulation_indicators';
import { MAX_COMBINED_REGIMES, REGIME_KEYS } from '#types/simulation_regimes';

export const createSimulationValidator = vine.create({
    name: vine.string().trim().minLength(1).maxLength(255),
    startMonth: vine.string().regex(/^\d{4}-\d{2}$/),
    context: vine.string().trim().maxLength(1000).optional(),
    // Régime de départ : 1 à 3 régimes, le dominant en premier ; absent = démocratie représentative.
    regimes: vine.array(vine.enum(REGIME_KEYS)).distinct().minLength(1).maxLength(MAX_COMBINED_REGIMES).optional(),
});

export const announceValidator = vine.create({
    text: vine.string().trim().minLength(1),
    effectiveMonth: vine
        .string()
        .regex(/^\d{4}-\d{2}$/)
        .optional(),
});

export const respondEventValidator = vine.create({
    eventId: vine.string().trim().minLength(1),
    response: vine.string().trim().optional(),
});

export const visibleIndicatorsValidator = vine.create({
    // Tableau vide accepté (tout masquer) ; absent ou null : retour à la sélection par défaut.
    keys: vine.array(vine.enum(INDICATOR_KEYS)).distinct().maxLength(INDICATOR_KEYS.length).nullable(),
});
