import UserToken from '#models/user_token';
import UserTokenTypeEnum from '#types/enum/user_token_type_enum';
export default class UserTokenRepository {
    private static hash;
    create(userId: string, type: UserTokenTypeEnum, expiresInHours?: number): Promise<string>;
    findValid(token: string, type: UserTokenTypeEnum): Promise<UserToken | null>;
    consume(token: string, type: UserTokenTypeEnum): Promise<void>;
}
