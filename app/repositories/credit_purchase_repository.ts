import type { DateTime } from 'luxon';
import type { TransactionClientContract } from '@adonisjs/lucid/types/database';
import BaseRepository from '#repositories/base/base_repository';
import CreditPurchase from '#models/credit_purchase';
import CreditPurchaseStatusEnum from '#types/enum/credit_purchase_status_enum';

export default class CreditPurchaseRepository extends BaseRepository<typeof CreditPurchase> {
    constructor() {
        super(CreditPurchase);
    }

    async lockById(id: string, trx: TransactionClientContract): Promise<CreditPurchase | null> {
        return CreditPurchase.query({ client: trx }).where('id', id).forUpdate().first();
    }

    async lockByPaymentIntent(paymentIntentId: string, trx: TransactionClientContract): Promise<CreditPurchase | null> {
        return CreditPurchase.query({ client: trx }).where('stripe_payment_intent_id', paymentIntentId).forUpdate().first();
    }

    async findByCheckoutSession(sessionId: string): Promise<CreditPurchase | null> {
        return CreditPurchase.query().where('stripe_checkout_session_id', sessionId).first();
    }

    /** Achats payés (y compris remboursés ou contestés ensuite), pour l'historique et l'export RGPD. */
    async findCompletedByUser(userId: string): Promise<CreditPurchase[]> {
        return CreditPurchase.query().where('user_id', userId).whereNot('status', CreditPurchaseStatusEnum.PENDING).orderBy('created_at', 'desc');
    }

    /** Chiffre d'affaires encaissé depuis une date (achats remboursés ou contestés exclus). */
    async revenueSince(since: DateTime): Promise<{ count: number; amountCents: number }> {
        const rows = await CreditPurchase.query()
            .where('status', CreditPurchaseStatusEnum.PAID)
            .where('paid_at', '>=', since.toSQL()!)
            .select(CreditPurchase.query().client.raw('count(*) as count'), CreditPurchase.query().client.raw('coalesce(sum(amount_cents), 0) as amount'));
        return { count: Number(rows[0].$extras.count), amountCents: Number(rows[0].$extras.amount) };
    }

    /** Sessions jamais payées : purgées après un délai (elles ne contiennent que l'éventuel email d'un destinataire de cadeau). */
    async purgeAbandoned(olderThan: DateTime): Promise<number> {
        const deleted = await CreditPurchase.query().where('status', CreditPurchaseStatusEnum.PENDING).where('created_at', '<', olderThan.toSQL()!).delete();
        return Array.isArray(deleted) ? deleted.length : Number(deleted);
    }
}
