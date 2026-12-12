import { type HttpContext } from '@adonisjs/core/http';
import logger from '@adonisjs/core/services/logger';
import type Stripe from 'stripe';
import StripeService from '#services/stripe_service';
import PurchaseService from '#services/purchase_service';
import CreditPurchaseStatusEnum from '#types/enum/credit_purchase_status_enum';

const paymentIntentId = (value: string | Stripe.PaymentIntent | null): string | null => (typeof value === 'string' ? value : (value?.id ?? null));

/** Webhook Stripe : signature vérifiée sur le corps brut, traitement idempotent (Stripe peut renvoyer un événement). */
export default class StripeWebhookController {
    constructor(
        private readonly stripeService: StripeService = new StripeService(),
        private readonly purchaseService: PurchaseService = new PurchaseService()
    ) {}

    public async handle({ request, response }: HttpContext) {
        let event: Stripe.Event;
        try {
            event = this.stripeService.constructWebhookEvent(request.raw() ?? '', request.header('stripe-signature'));
        } catch (err) {
            logger.warn({ err }, 'stripe webhook rejected');
            return response.badRequest({ error: 'invalid signature' });
        }

        // Une erreur ici renvoie 500 : Stripe retentera l'envoi plus tard.
        switch (event.type) {
            case 'checkout.session.completed':
            case 'checkout.session.async_payment_succeeded': {
                await this.purchaseService.fulfillCheckoutSession(event.data.object);
                break;
            }
            case 'charge.refunded': {
                // Remboursement total uniquement ; un remboursement partiel est un geste commercial qui ne retire rien.
                const charge = event.data.object;
                const id = paymentIntentId(charge.payment_intent);
                if (charge.refunded && id) await this.purchaseService.reversePayment(id, CreditPurchaseStatusEnum.REFUNDED);
                break;
            }
            case 'charge.dispute.created': {
                const id = paymentIntentId(event.data.object.payment_intent);
                if (id) await this.purchaseService.reversePayment(id, CreditPurchaseStatusEnum.DISPUTED);
                break;
            }
            default:
                break;
        }

        return response.ok({ received: true });
    }
}
