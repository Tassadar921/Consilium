import { BaseModel, column } from '@adonisjs/lucid/orm';
import { DateTime } from 'luxon';
import type CreditTransactionTypeEnum from '#types/enum/credit_transaction_type_enum';

/** Registre immuable des mouvements de crédits : une ligne n'est jamais modifiée ni supprimée. */
export default class CreditTransaction extends BaseModel {
    static table = 'credit_transactions';

    @column({ isPrimary: true })
    declare id: string;

    /** Null une fois le compte supprimé (seules les traces de paiement sont alors conservées). */
    @column()
    declare userId: string | null;

    @column()
    declare type: CreditTransactionTypeEnum;

    @column()
    declare amount: number;

    @column()
    declare balanceAfter: number;

    @column()
    declare aiUsageLogId: string | null;

    @column()
    declare description: string | null;

    @column({
        prepare: (v) => (v === null || v === undefined ? null : JSON.stringify(v)),
        consume: (v) => (typeof v === 'string' ? JSON.parse(v) : v),
    })
    declare metadata: Record<string, unknown> | null;

    @column.dateTime({ autoCreate: true })
    declare createdAt: DateTime;
}
