import { HttpContext } from '@adonisjs/core/http';
import UserTokenRepository from '#repositories/user_token_repository';
export default class EmailVerificationController {
    private readonly tokenRepository;
    constructor(tokenRepository?: UserTokenRepository);
    show({ request, response, session, auth, i18n }: HttpContext): Promise<void>;
}
