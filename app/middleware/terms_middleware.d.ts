import type { HttpContext } from '@adonisjs/core/http';
import type { NextFn } from '@adonisjs/core/types/http';
import TermsVersionRepository from '#repositories/terms_version_repository';
export default class TermsMiddleware {
    private readonly termsVersionRepository;
    constructor(termsVersionRepository: TermsVersionRepository);
    handle({ auth, response }: HttpContext, next: NextFn): Promise<any>;
}
