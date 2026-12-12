import { type HttpContext } from '@adonisjs/core/http';
import logger from '@adonisjs/core/services/logger';
import creditsConfig from '#config/credits';
import { checkoutValidator } from '#validators/credits';
import StripeService, { type CreditPack } from '#services/stripe_service';
import PurchaseService, { PurchaseError } from '#services/purchase_service';
import { GiftError } from '#services/gift_service';
import CreditPurchaseRepository from '#repositories/credit_purchase_repository';

export default class CreditsController {
    constructor(
        private readonly stripeService: StripeService = new StripeService(),
        private readonly purchaseService: PurchaseService = new PurchaseService(),
        private readonly purchaseRepository: CreditPurchaseRepository = new CreditPurchaseRepository()
    ) {}

    public async index({ inertia, auth, request }: HttpContext) {
        let packs: CreditPack[] = [];
        try {
            packs = await this.stripeService.listPacks();
        } catch (err) {
            logger.error({ err }, 'unable to load credit packs from Stripe');
        }

        return inertia.render('credits/index', {
            balance: auth.user!.creditBalance,
            packs: packs.map((pack) => ({ lookupKey: pack.lookupKey, credits: pack.credits, amountCents: pack.amountCents, currency: pack.currency })),
            vatMention: creditsConfig.vat.applicable ? null : creditsConfig.vat.mention,
            gifts: { maxPerDay: creditsConfig.gifts.maxPerBuyerPerDay, expiryMonths: creditsConfig.gifts.expiryMonths, messageMaxLength: creditsConfig.gifts.messageMaxLength },
            preselected: request.qs().pack ?? null,
        });
    }

    public async checkout({ request, auth, inertia, session, response, i18n }: HttpContext) {
        const payload = await request.validateUsing(checkoutValidator);
        const user = auth.user!;

        try {
            const url = await this.purchaseService.startCheckout({
                user,
                lookupKey: payload.lookupKey,
                gift: payload.isGift && payload.giftEmail ? { email: payload.giftEmail, message: payload.giftMessage ?? null } : null,
            });
            return inertia.location(url);
        } catch (err) {
            if (err instanceof GiftError || err instanceof PurchaseError) {
                session.flash('error', i18n.t(`messages.credits.checkout.${err.code}`, { max: creditsConfig.gifts.maxPerBuyerPerDay }));
            } else {
                logger.error({ err, userId: user.id }, 'checkout session creation failed');
                session.flash('error', i18n.t('messages.credits.checkout.unavailable'));
            }
            return response.redirect().toRoute('credits.index');
        }
    }

    /** Retour de Stripe : on livre tout de suite (le webhook fera de même, sans double crédit). */
    public async success({ request, auth, inertia, response }: HttpContext) {
        const sessionId = String(request.qs().session_id ?? '');
        const purchase = sessionId ? await this.purchaseRepository.findByCheckoutSession(sessionId) : null;
        if (!purchase || purchase.userId !== auth.user!.id) return response.redirect().toRoute('credits.index');

        let result: string = purchase.status;
        try {
            const outcome = await this.purchaseService.fulfillCheckoutSession(sessionId);
            if (outcome === 'unpaid') result = 'pending';
        } catch (err) {
            logger.error({ err, purchaseId: purchase.id }, 'fulfillment on return failed');
        }
        await purchase.refresh();
        await auth.user!.refresh();

        return inertia.render('credits/success', {
            status: result === 'pending' ? 'pending' : purchase.status,
            credits: purchase.credits,
            isGift: Boolean(purchase.creditGiftId),
            balance: auth.user!.creditBalance,
        });
    }
}
