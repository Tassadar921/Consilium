import { BaseModel } from '@adonisjs/lucid/orm';
import type { BelongsTo } from '@adonisjs/lucid/types/relations';
import { DateTime } from 'luxon';
import User from '#models/user';
import UserTokenTypeEnum from '#types/enum/user_token_type_enum';
export default class UserToken extends BaseModel {
    static table: string;
    id: string;
    userId: string;
    type: UserTokenTypeEnum;
    tokenHash: string;
    expiresAt: DateTime;
    createdAt: DateTime;
    user: BelongsTo<typeof User>;
}
