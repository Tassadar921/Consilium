import { BaseModel, column } from '@adonisjs/lucid/orm';
import { DateTime } from 'luxon';

export default class SignupBonusClaim extends BaseModel {
    static table = 'signup_bonus_claims';

    @column({ isPrimary: true })
    declare id: string;

    @column()
    declare userId: string | null;

    @column()
    declare emailHash: string;

    @column()
    declare ipHash: string | null;

    @column.dateTime({ autoCreate: true })
    declare createdAt: DateTime;
}
