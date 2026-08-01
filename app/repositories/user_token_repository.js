import { createHash, randomBytes } from 'node:crypto';
import { DateTime } from 'luxon';
import UserToken from '#models/user_token';
export default class UserTokenRepository {
    static hash(token) {
        return createHash('sha256').update(token).digest('hex');
    }
    async create(userId, type, expiresInHours = 1) {
        await UserToken.query().where('user_id', userId).where('type', type).delete();
        const token = randomBytes(32).toString('hex');
        await UserToken.create({
            userId,
            type,
            tokenHash: UserTokenRepository.hash(token),
            expiresAt: DateTime.now().plus({ hours: expiresInHours }),
        });
        return token;
    }
    async findValid(token, type) {
        return UserToken.query().where('token_hash', UserTokenRepository.hash(token)).where('type', type).where('expires_at', '>', DateTime.now().toSQL()).first();
    }
    async consume(token, type) {
        await UserToken.query().where('token_hash', UserTokenRepository.hash(token)).where('type', type).delete();
    }
}
