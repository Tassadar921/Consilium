import { BaseModel, column } from '@adonisjs/lucid/orm';
import { DateTime } from 'luxon';
import type CreditPurchaseStatusEnum from '#types/enum/credit_purchase_status_enum';

export default class CreditPurchase extends BaseModel {
    static table = 'credit_purchases';

    @column({ isPrimary: true })
    declare id: string;

    @column()
    declare userId: string | null;

    @column()
    declare status: CreditPurchaseStatusEnum;

    @column()
    declare lookupKey: string;

    @column()
    declare credits: number;

    @column()
    declare amountCents: number;

    @column()
    declare currency: string;

    @column()
    declare stripeCheckoutSessionId: string | null;

    @column()
    declare stripePaymentIntentId: string | null;

    @column()
    declare giftRecipientEmail: string | null;

    @column()
    declare giftMessage: string | null;

    @column()
    declare creditGiftId: string | null;

    @column.dateTime()
    declare withdrawalWaiverAt: DateTime;

    @column.dateTime()
    declare termsVersionAt: DateTime | null;

    @column.dateTime()
    declare paidAt: DateTime | null;

    @column.dateTime()
    declare reversedAt: DateTime | null;

    @column.dateTime({ autoCreate: true })
    declare createdAt: DateTime;

    @column.dateTime({ autoCreate: true, autoUpdate: true })
    declare updatedAt: DateTime | null;
}
