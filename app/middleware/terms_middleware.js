var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { inject } from '@adonisjs/core';
import cache from '@adonisjs/cache/services/main';
import { TERMS_CACHE_KEY, TERMS_CACHE_TAG } from '#repositories/terms_version_repository';
import { isTermsOutdated, isAccountDeactivated, deserializeTermsVersion } from '#helpers/terms_helper';
let TermsMiddleware = class TermsMiddleware {
    termsVersionRepository;
    constructor(termsVersionRepository) {
        this.termsVersionRepository = termsVersionRepository;
    }
    async handle({ auth, response }, next) {
        const user = auth.user;
        const latest = deserializeTermsVersion(await cache.getOrSet({
            key: TERMS_CACHE_KEY,
            ttl: '24h',
            tags: [TERMS_CACHE_TAG],
            factory: () => this.termsVersionRepository.getLatest(),
        }));
        if (isTermsOutdated(user, latest) && isAccountDeactivated(user, latest)) {
            return response.redirect().toRoute('terms.show');
        }
        return next();
    }
};
TermsMiddleware = __decorate([
    inject()
], TermsMiddleware);
export default TermsMiddleware;
