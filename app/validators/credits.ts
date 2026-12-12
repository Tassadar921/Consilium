import vine from '@vinejs/vine';
import creditsConfig from '#config/credits';

export const checkoutValidator = vine.create({
    lookupKey: vine.enum(creditsConfig.packs.map((pack) => pack.lookupKey)),
    // Renonciation expresse au droit de rétractation (art. L221-28 13° du Code de la consommation) : case non cochée par défaut.
    withdrawalWaiver: vine.accepted(),
    isGift: vine.boolean().optional(),
    giftEmail: vine.string().trim().email().maxLength(100).confirmed({ confirmationField: 'giftEmailConfirmation' }).optional().requiredWhen('isGift', '=', true),
    giftMessage: vine.string().trim().maxLength(creditsConfig.gifts.messageMaxLength).optional(),
});
