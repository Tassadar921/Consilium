var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { inject } from '@adonisjs/core';
import cache from '@adonisjs/cache/services/main';
import TermsVersionRepository, { TERMS_CACHE_TAG } from '#repositories/terms_version_repository';
import { invalidateTermsValidator } from '#validators/admin/dashboard';
let DashboardController = class DashboardController {
    termsVersionRepository;
    constructor(termsVersionRepository = new TermsVersionRepository()) {
        this.termsVersionRepository = termsVersionRepository;
    }
    async index({ inertia }) {
        return inertia.render('admin/dashboard', {});
    }
    async invalidateTerms({ request, response, session, i18n }) {
        const { gracePeriodDays, note } = await request.validateUsing(invalidateTermsValidator);
        await this.termsVersionRepository.invalidate({ gracePeriodDays, note });
        await cache.deleteByTag({ tags: [TERMS_CACHE_TAG] });
        session.flash('success', i18n.t('messages.admin.terms.invalidated'));
        return response.redirect().toRoute('admin.dashboard');
    }
};
DashboardController = __decorate([
    inject()
], DashboardController);
export default DashboardController;
