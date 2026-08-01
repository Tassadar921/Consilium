import { HttpContext } from '@adonisjs/core/http';
import TermsVersionRepository from '#repositories/terms_version_repository';
export default class DashboardController {
    private readonly termsVersionRepository;
    constructor(termsVersionRepository?: TermsVersionRepository);
    index({ inertia }: HttpContext): Promise<string | import("@adonisjs/inertia/types").PageObject<never>>;
    invalidateTerms({ request, response, session, i18n }: HttpContext): Promise<void>;
}
