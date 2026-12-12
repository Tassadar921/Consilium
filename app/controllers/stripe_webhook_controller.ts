import { type HttpContext } from '@adonisjs/core/http';
import logger from '@adonisjs/core/services/logger';
import type Stripe from 'stripe';
import StripeService from '#services/stripe_service';
import PurchaseService from '#services/purchase_service';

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
        await this.purchaseService.handleEvent(event);

        return response.ok({ received: true });
    }
}
