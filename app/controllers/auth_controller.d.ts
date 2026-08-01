import { HttpContext } from '@adonisjs/core/http';
import TermsVersionRepository from '#repositories/terms_version_repository';
export default class AuthController {
    private readonly termsVersionRepository;
    constructor(termsVersionRepository?: TermsVersionRepository);
    logout({ auth, response, session, i18n }: HttpContext): Promise<void>;
    login({ request, auth, response, session, i18n }: HttpContext): Promise<void>;
}
