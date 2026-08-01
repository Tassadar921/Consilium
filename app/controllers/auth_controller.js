var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import logger from '@adonisjs/core/services/logger';
import User from '#models/user';
import { inject } from '@adonisjs/core';
import { DateTime } from 'luxon';
import cache from '@adonisjs/cache/services/main';
import { loginValidator } from '#validators/auth';
import TermsVersionRepository, { TERMS_CACHE_KEY, TERMS_CACHE_TAG } from '#repositories/terms_version_repository';
import { isTermsOutdated, isAccountDeactivated, deserializeTermsVersion } from '#helpers/terms_helper';
let AuthController = class AuthController {
    termsVersionRepository;
    constructor(termsVersionRepository = new TermsVersionRepository()) {
        this.termsVersionRepository = termsVersionRepository;
    }
    async logout({ auth, response, session, i18n }) {
        await auth.use('web').logout();
        session.flash('success', i18n.t('messages.auth.logout.success'));
        return response.redirect().toRoute('home');
    }
    async login({ request, auth, response, session, i18n }) {
        const { email, password, acceptTerms } = await request.validateUsing(loginValidator);
        try {
            const user = await User.verifyCredentials(email, password);
            if (!user.enabled) {
                session.flash('error', i18n.t('messages.auth.login.notEnabled'));
                return response.redirect().back();
            }
            const latest = deserializeTermsVersion(await cache.getOrSet({
                key: TERMS_CACHE_KEY,
                ttl: '24h',
                tags: [TERMS_CACHE_TAG],
                factory: () => this.termsVersionRepository.getLatest(),
            }));
            if (isTermsOutdated(user, latest) && isAccountDeactivated(user, latest)) {
                if (!acceptTerms) {
                    session.flash('requireTermsAcceptance', true);
                    return response.redirect().back();
                }
                user.acceptedTermsAt = DateTime.now();
                await user.save();
            }
            await auth.use('web').login(user);
            user.lastLoginAt = DateTime.now();
            await user.save();
            return response.redirect().toRoute('simulator.index');
        }
        catch (e) {
            logger.warn({ err: e }, 'auth.login failed');
            session.flash('error', i18n.t('messages.auth.login.error'));
            return response.redirect().back();
        }
    }
};
AuthController = __decorate([
    inject()
], AuthController);
export default AuthController;
