import { BaseModel, column } from '@adonisjs/lucid/orm';
import { DateTime } from 'luxon';
import type CreditGiftStatusEnum from '#types/enum/credit_gift_status_enum';

export default class CreditGift extends BaseModel {
    static table = 'credit_gifts';

    @column({ isPrimary: true })
    declare id: string;

    @column()
    declare buyerUserId: string | null;

    @column()
    declare recipientEmail: string | null;

    @column()
    declare recipientUserId: string | null;

    @column()
    declare amount: number;

    @column()
    declare message: string | null;

    @column()
    declare status: CreditGiftStatusEnum;

    @column()
    declare paymentReference: string | null;

    @column.dateTime()
    declare expiresAt: DateTime;

    @column.dateTime()
    declare claimedAt: DateTime | null;

    @column.dateTime()
    declare returnedAt: DateTime | null;

    @column.dateTime({ autoCreate: true })
    declare createdAt: DateTime;

    @column.dateTime({ autoCreate: true, autoUpdate: true })
    declare updatedAt: DateTime | null;
}
