import Stripe from 'stripe';
import cache from '@adonisjs/cache/services/main';
import env from '#start/env';
import creditsConfig from '#config/credits';

export type CreditPack = {
    lookupKey: string;
    priceId: string;
    credits: number;
    amountCents: number;
    currency: string;
    name: string;
};

const PACKS_CACHE_KEY = 'stripe:credit-packs';

let client: Stripe | null = null;

/** Accès à l'API Stripe. La version d'API est celle épinglée par le SDK installé. */
export default class StripeService {
    get client(): Stripe {
        client ??= new Stripe(env.get('STRIPE_SECRET_KEY'));
        return client;
    }

    /** Packs en vente, dans l'ordre de la configuration. Prix lus chez Stripe (cache 1 h), crédits lus dans la configuration. */
    async listPacks(): Promise<CreditPack[]> {
        return cache.getOrSet({
            key: PACKS_CACHE_KEY,
            ttl: '1h',
            factory: async () => {
                const prices = await this.client.prices.list({
                    lookup_keys: creditsConfig.packs.map((pack) => pack.lookupKey),
                    active: true,
                    expand: ['data.product'],
                    limit: 100,
                });
                return creditsConfig.packs.flatMap((pack) => {
                    const price = prices.data.find((p) => p.lookup_key === pack.lookupKey);
                    if (!price?.unit_amount || price.type !== 'one_time') return [];
                    const product = price.product as Stripe.Product;
                    return [{ lookupKey: pack.lookupKey, priceId: price.id, credits: pack.credits, amountCents: price.unit_amount, currency: price.currency, name: product.name }];
                });
            },
        });
    }

    async findPack(lookupKey: string): Promise<CreditPack | null> {
        const packs = await this.listPacks();
        return packs.find((pack) => pack.lookupKey === lookupKey) ?? null;
    }

    /** Vérifie la signature d'un webhook ; lève une erreur si elle est absente, invalide ou si le secret n'est pas configuré. */
    constructWebhookEvent(rawBody: string, signature: string | undefined): Stripe.Event {
        const secret = env.get('STRIPE_WEBHOOK_SECRET');
        if (!secret) throw new Error('STRIPE_WEBHOOK_SECRET is not configured');
        if (!signature) throw new Error('Missing Stripe-Signature header');
        return this.client.webhooks.constructEvent(rawBody, signature, secret);
    }
}
