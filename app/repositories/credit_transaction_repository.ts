import type { DateTime } from 'luxon';
import type { TransactionClientContract } from '@adonisjs/lucid/types/database';
import BaseRepository from '#repositories/base/base_repository';
import CreditTransaction from '#models/credit_transaction';
import type CreditTransactionTypeEnum from '#types/enum/credit_transaction_type_enum';

export default class CreditTransactionRepository extends BaseRepository<typeof CreditTransaction> {
    constructor() {
        super(CreditTransaction);
    }

    async existsForUser(userId: string, type: CreditTransactionTypeEnum, trx?: TransactionClientContract): Promise<boolean> {
        const query = trx ? CreditTransaction.query({ client: trx }) : CreditTransaction.query();
        const row = await query.where('user_id', userId).where('type', type).first();
        return row !== null;
    }

    async existsForUserSince(userId: string, type: CreditTransactionTypeEnum, since: DateTime, trx?: TransactionClientContract): Promise<boolean> {
        const query = trx ? CreditTransaction.query({ client: trx }) : CreditTransaction.query();
        const row = await query.where('user_id', userId).where('type', type).where('created_at', '>=', since.toSQL()!).first();
        return row !== null;
    }

    /** Total des mouvements par type depuis une date. */
    async sumByTypeSince(since: DateTime): Promise<Record<string, number>> {
        const rows = await CreditTransaction.query().where('created_at', '>=', since.toSQL()!).groupBy('type').select('type').sum('amount as total');
        return Object.fromEntries(rows.map((row) => [row.type, Number(row.$extras.total)]));
    }

    async findByUser(userId: string, limit?: number): Promise<CreditTransaction[]> {
        const query = CreditTransaction.query().where('user_id', userId).orderBy('created_at', 'desc');
        if (limit) query.limit(limit);
        return query;
    }

    async deleteForUserExcept(userId: string, keptTypes: CreditTransactionTypeEnum[], trx: TransactionClientContract): Promise<void> {
        await CreditTransaction.query({ client: trx }).where('user_id', userId).whereNotIn('type', keptTypes).delete();
    }
}
