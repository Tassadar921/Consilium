import vine from '@vinejs/vine';

export const createSimulationValidator = vine.create({
    name: vine.string().trim().minLength(1).maxLength(255),
    startMonth: vine.string().regex(/^\d{4}-\d{2}$/),
    context: vine.string().trim().maxLength(1000).optional(),
});

export const announceValidator = vine.create({
    text: vine.string().trim().minLength(1),
});

export const respondEventValidator = vine.create({
    response: vine.string().trim().optional(),
});
