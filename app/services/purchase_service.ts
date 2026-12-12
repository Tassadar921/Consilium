import db from '@adonisjs/lucid/services/db';
import mail from '@adonisjs/mail/services/main';
import router from '@adonisjs/core/services/router';
import logger from '@adonisjs/core/services/logger';
import i18nManager from '@adonisjs/i18n/services/main';
import { DateTime } from 'luxon';
import type Stripe from 'stripe';
import env from '#start/env';
import creditsConfig from '#config/credits';
import legalConfig from '#config/legal';
import type CreditGift from '#models/credit_gift';
import type CreditPurchase from '#models/credit_purchase';
import CreditPurchaseRepository from '#repositories/credit_purchase_repository';
import CreditGiftRepository from '#repositories/credit_gift_repository';
import TermsVersionRepository from '#repositories/terms_version_repository';
import UserRepository from '#repositories/user_repository';
import CreditService from '#services/credit_service';
import GiftService from '#services/gift_service';
import StripeService from '#services/stripe_service';
import CreditPurchaseStatusEnum from '#types/enum/credit_purchase_status_enum';
import CreditTransactionTypeEnum from '#types/enum/credit_transaction_type_enum';
import CreditGiftStatusEnum from '#types/enum/credit_gift_status_enum';

export class PurchaseError extends Error {
    constructor(readonly code: 'unknown_pack') {
        super(code);
    }
}

export type CheckoutParams = {
    user: { id: string; email: string; username: string };
    lookupKey: string;
    gift?: { email: string; message?: string | null } | null;
};

export type FulfillResult = 'fulfilled' | 'already_processed' | 'unpaid' | 'unknown';

/**
 * Achat de crédits par Stripe Checkout. La commande est enregistrée avant le paiement (avec la preuve de renonciation
 * au droit de rétractation), puis livrée une seule fois, par le webhook ou au retour du client, selon ce qui arrive en premier.
 */
export default class PurchaseService {
    constructor(
        private readonly stripe: StripeService = new StripeService(),
        private readonly purchaseRepository: CreditPurchaseRepository = new CreditPurchaseRepository(),
        private readonly giftRepository: CreditGiftRepository = new CreditGiftRepository(),
        private readonly termsRepository: TermsVersionRepository = new TermsVersionRepository(),
        private readonly userRepository: UserRepository = new UserRepository(),
        private readonly creditService: CreditService = new CreditService(),
        private readonly giftService: GiftService = new GiftService()
    ) {}

    /** Ouvre une session de paiement et renvoie l'URL Stripe vers laquelle rediriger le client. */
    async startCheckout(params: CheckoutParams): Promise<string> {
        const pack = await this.stripe.findPack(params.lookupKey);
        if (!pack) throw new PurchaseError('unknown_pack');
        if (params.gift) await this.giftService.assertCanGift(params.user, params.gift.email);

        const latestTerms = await this.termsRepository.getLatest();
        const purchase = await this.purchaseRepository.create({
            userId: params.user.id,
            status: CreditPurchaseStatusEnum.PENDING,
            lookupKey: pack.lookupKey,
            credits: pack.credits,
            amountCents: pack.amountCents,
            currency: pack.currency,
            giftRecipientEmail: params.gift?.email.trim() ?? null,
            giftMessage: params.gift?.message?.trim().slice(0, creditsConfig.gifts.messageMaxLength) || null,
            withdrawalWaiverAt: DateTime.now(),
            termsVersionAt: latestTerms ? DateTime.fromISO(latestTerms.invalidatedAt) : null,
        });

        const session = await this.stripe.client.checkout.sessions.create(
            {
                mode: 'payment',
                line_items: [{ price: pack.priceId, quantity: 1 }],
                customer_email: params.user.email,
                client_reference_id: purchase.id,
                metadata: { purchaseId: purchase.id },
                payment_intent_data: { metadata: { purchaseId: purchase.id } },
                locale: 'fr',
                success_url: `${this.url('credits.success')}?session_id={CHECKOUT_SESSION_ID}`,
                cancel_url: this.url('credits.index'),
            },
            { idempotencyKey: `checkout-${purchase.id}` }
        );

        purchase.stripeCheckoutSessionId = session.id;
        await purchase.save();
        return session.url!;
    }

    /** Livre une commande payée. Idempotent : sans effet si elle a déjà été livrée. */
    async fulfillCheckoutSession(sessionOrId: Stripe.Checkout.Session | string): Promise<FulfillResult> {
        const session = typeof sessionOrId === 'string' ? await this.stripe.client.checkout.sessions.retrieve(sessionOrId) : sessionOrId;
        if (session.payment_status !== 'paid') return 'unpaid';

        const purchaseId = session.metadata?.purchaseId ?? session.client_reference_id;
        if (!purchaseId) return 'unknown';
        const paymentIntentId = typeof session.payment_intent === 'string' ? session.payment_intent : (session.payment_intent?.id ?? null);

        const outcome = await db.transaction(async (trx) => {
            const purchase = await this.purchaseRepository.lockById(purchaseId, trx);
            if (!purchase) return null;
            if (purchase.status !== CreditPurchaseStatusEnum.PENDING) return { purchase, gift: null, delivered: false };

            const buyer = purchase.userId ? await this.userRepository.find(purchase.userId) : null;
            let gift: CreditGift | null = null;

            if (!buyer) {
                // Compte supprimé entre le paiement et sa confirmation : rien à créditer, remboursement à faire depuis Stripe.
                logger.error({ purchaseId }, 'paid purchase without buyer account');
            } else if (purchase.giftRecipientEmail) {
                gift = await this.giftService.recordGift(
                    { buyer, recipientEmail: purchase.giftRecipientEmail, amount: purchase.credits, message: purchase.giftMessage, paymentReference: session.id },
                    trx
                );
                purchase.creditGiftId = gift.id;
                // L'adresse du destinataire vit désormais dans le cadeau, effacé à sa réclamation.
                purchase.giftRecipientEmail = null;
                purchase.giftMessage = null;
            } else {
                await this.userRepository.lockForUpdate(buyer.id, trx);
                await this.creditService.applyMovement(trx, buyer.id, purchase.credits, CreditTransactionTypeEnum.PURCHASE, {
                    description: `Achat de ${purchase.credits} crédits`,
                    metadata: { purchaseId: purchase.id },
                });
            }

            purchase.useTransaction(trx);
            purchase.merge({ status: CreditPurchaseStatusEnum.PAID, paidAt: DateTime.now(), stripePaymentIntentId: paymentIntentId });
            await purchase.save();
            return { purchase, gift, delivered: true, buyer };
        });

        if (!outcome) return 'unknown';
        if (!outcome.delivered) return 'already_processed';

        if (outcome.buyer) {
            if (outcome.gift) await this.giftService.deliverGift(outcome.gift, outcome.buyer).catch((err) => logger.error({ err, purchaseId }, 'gift delivery failed'));
            await this.sendConfirmation(outcome.purchase, outcome.buyer, outcome.gift);
        }
        return 'fulfilled';
    }

    /**
     * Remboursement ou contestation : retire les crédits encore disponibles (jamais plus que ce qui a été acheté,
     * jamais en dessous de zéro) et annule un cadeau pas encore réclamé.
     */
    async reversePayment(paymentIntentId: string, status: CreditPurchaseStatusEnum.REFUNDED | CreditPurchaseStatusEnum.DISPUTED): Promise<boolean> {
        return db.transaction(async (trx) => {
            const purchase = await this.purchaseRepository.lockByPaymentIntent(paymentIntentId, trx);
            if (!purchase || purchase.status !== CreditPurchaseStatusEnum.PAID) return false;

            let holderId: string | null = purchase.userId;
            if (purchase.creditGiftId) {
                const gift = await this.giftRepository.lockById(purchase.creditGiftId, trx);
                holderId = null;
                if (gift?.status === CreditGiftStatusEnum.PENDING) {
                    gift.useTransaction(trx);
                    gift.merge({ status: CreditGiftStatusEnum.RETURNED, returnedAt: DateTime.now(), recipientEmail: null });
                    await gift.save();
                } else if (gift?.status === CreditGiftStatusEnum.CLAIMED) {
                    holderId = gift.recipientUserId;
                } else if (gift?.status === CreditGiftStatusEnum.RETURNED) {
                    holderId = gift.buyerUserId;
                }
            }

            if (holderId) {
                await this.userRepository.lockForUpdate(holderId, trx);
                const balance = await this.userRepository.getCreditBalance(holderId, trx);
                const debit = Math.min(purchase.credits, Math.max(balance, 0));
                if (debit > 0) {
                    await this.creditService.applyMovement(trx, holderId, -debit, CreditTransactionTypeEnum.REFUND, {
                        description: status === CreditPurchaseStatusEnum.DISPUTED ? 'Paiement contesté' : 'Achat remboursé',
                        metadata: { purchaseId: purchase.id },
                    });
                }
            }

            purchase.useTransaction(trx);
            purchase.merge({ status, reversedAt: DateTime.now() });
            await purchase.save();
            return true;
        });
    }

    /**
     * Traite un événement Stripe (webhook ou rattrapage). Idempotent : rejouer un événement déjà appliqué est sans effet.
     * Renvoie false pour un type d'événement ignoré.
     */
    async handleEvent(event: Stripe.Event): Promise<boolean> {
        const paymentIntentId = (value: string | Stripe.PaymentIntent | null): string | null => (typeof value === 'string' ? value : (value?.id ?? null));

        switch (event.type) {
            case 'checkout.session.completed':
            case 'checkout.session.async_payment_succeeded': {
                await this.fulfillCheckoutSession(event.data.object);
                return true;
            }
            case 'charge.refunded': {
                // Remboursement total uniquement ; un remboursement partiel est un geste commercial qui ne retire rien.
                const charge = event.data.object;
                const id = paymentIntentId(charge.payment_intent);
                if (charge.refunded && id) await this.reversePayment(id, CreditPurchaseStatusEnum.REFUNDED);
                return true;
            }
            case 'charge.dispute.created': {
                const id = paymentIntentId(event.data.object.payment_intent);
                if (id) await this.reversePayment(id, CreditPurchaseStatusEnum.DISPUTED);
                return true;
            }
            default:
                return false;
        }
    }

    /**
     * Rattrapage des webhooks manqués (serveur indisponible, secret mal configuré…) : relit les événements Stripe récents
     * et les applique. Stripe conserve les événements 30 jours.
     */
    async reconcileRecentEvents(days = 7): Promise<{ processed: number; failed: number }> {
        let processed = 0;
        let failed = 0;
        const since = Math.floor(DateTime.now().minus({ days }).toSeconds());
        const events = this.stripe.client.events.list({
            types: ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'charge.refunded', 'charge.dispute.created'],
            created: { gte: since },
            limit: 100,
        });
        // Du plus ancien au plus récent : un paiement doit être livré avant d'être remboursé.
        const ordered: Stripe.Event[] = [];
        for await (const event of events) ordered.push(event);
        for (const event of ordered.reverse()) {
            try {
                if (await this.handleEvent(event)) processed++;
            } catch (err) {
                failed++;
                logger.error({ err, eventId: event.id }, 'stripe reconciliation failed for event');
            }
        }
        return { processed, failed };
    }

    /** Email de confirmation : vaut note (achat d'une prestation) et confirme la renonciation au droit de rétractation (art. L221-13). */
    private async sendConfirmation(purchase: CreditPurchase, buyer: { email: string; username: string }, gift: CreditGift | null): Promise<void> {
        const i18n = i18nManager.locale('fr');
        const amount = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: purchase.currency.toUpperCase() }).format(purchase.amountCents / 100);
        const data = {
            username: buyer.username,
            credits: purchase.credits.toLocaleString('fr-FR'),
            amount,
            date: (purchase.paidAt ?? DateTime.now()).setZone('Europe/Paris').setLocale('fr').toLocaleString(DateTime.DATETIME_MED),
            reference: purchase.id,
            editor: `${env.get('SITE_EDITOR_NAME')} (EI)`,
            address: legalConfig.editor.address,
            siret: legalConfig.editor.siret,
            vat: creditsConfig.vat.applicable ? '' : creditsConfig.vat.mention,
        };
        try {
            await mail.send((message) => {
                message
                    .to(buyer.email)
                    .from(env.get('NOREPLY_SENDER_EMAIL'), 'Consilium')
                    .subject(i18n.t('messages.mail.purchase.subject', data))
                    .htmlView('emails/gift', {
                        greeting: i18n.t('messages.mail.purchase.greeting', data),
                        paragraphs: [
                            i18n.t(gift ? 'messages.mail.purchase.bodyGift' : 'messages.mail.purchase.body', data),
                            i18n.t('messages.mail.purchase.receipt', data),
                            i18n.t('messages.mail.purchase.seller', data),
                            i18n.t('messages.mail.purchase.waiver', data),
                        ],
                        quote: null,
                        ctaLabel: i18n.t('messages.mail.purchase.cta'),
                        ctaUrl: this.url('simulator.index'),
                        footer: i18n.t('messages.mail.gift.footer'),
                        legalUrl: this.url('terms.show'),
                        footerPrivacy: i18n.t('messages.mail.purchase.terms'),
                    });
            });
        } catch (err) {
            logger.error({ err, purchaseId: purchase.id }, 'purchase confirmation email failed');
        }
    }

    private url(route: string): string {
        return `${env.get('APP_URL')}${router.makeUrl(route)}`;
    }
}
