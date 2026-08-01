var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { inject } from '@adonisjs/core';
import UserTransformer from '#transformers/user_transformer';
import BaseInertiaMiddleware from '@adonisjs/inertia/inertia_middleware';
import cache from '@adonisjs/cache/services/main';
import { isTermsOutdated, isAccountDeactivated, deserializeTermsVersion } from '#helpers/terms_helper';
import { TERMS_CACHE_KEY, TERMS_CACHE_TAG } from '#repositories/terms_version_repository';
let InertiaMiddleware = class InertiaMiddleware extends BaseInertiaMiddleware {
    termsVersionRepository;
    constructor(termsVersionRepository) {
        super();
        this.termsVersionRepository = termsVersionRepository;
    }
    async share(ctx) {
        const { session, auth } = ctx;
        const errorsBag = session?.flashMessages.get('errorsBag') ?? {};
        const error = Object.keys(errorsBag)
            .filter((code) => code !== 'E_VALIDATION_ERROR')
            .map((code) => errorsBag[code])[0];
        const latestTermsVersion = auth?.user
            ? deserializeTermsVersion(await cache.getOrSet({
                key: TERMS_CACHE_KEY,
                ttl: '24h',
                tags: [TERMS_CACHE_TAG],
                factory: () => this.termsVersionRepository.getLatest(),
            }))
            : null;
        const outdated = auth?.user ? isTermsOutdated(auth.user, latestTermsVersion) : false;
        const deactivated = outdated ? isAccountDeactivated(auth.user, latestTermsVersion) : false;
        return {
            errors: ctx.inertia.always(this.getValidationErrors(ctx)),
            flash: ctx.inertia.always({
                error: error ?? session?.flashMessages.get('error'),
                success: session?.flashMessages.get('success'),
                requireTermsAcceptance: session?.flashMessages.get('requireTermsAcceptance') ?? false,
            }),
            user: ctx.inertia.always(auth?.user ? new UserTransformer(auth.user).toObject() : undefined),
            termsOutdated: ctx.inertia.always(outdated),
            termsDeactivated: ctx.inertia.always(deactivated),
        };
    }
    async handle(ctx, next) {
        await this.init(ctx);
        const output = await next();
        this.dispose(ctx);
        return output;
    }
};
InertiaMiddleware = __decorate([
    inject()
], InertiaMiddleware);
export default InertiaMiddleware;
