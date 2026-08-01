import { HttpContext } from '@adonisjs/core/http';
import UserTokenRepository from '#repositories/user_token_repository';
export default class PasswordResetController {
    private readonly tokenRepository;
    constructor(tokenRepository?: UserTokenRepository);
    show({ inertia, request, response, session, i18n }: HttpContext): Promise<string | void | import("@adonisjs/inertia/types").PageObject<never>>;
    update({ request, response, session, i18n }: HttpContext): Promise<void>;
}
