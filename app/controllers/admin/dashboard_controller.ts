import { HttpContext } from '@adonisjs/core/http';
import { inject } from '@adonisjs/core';
import cache from '@adonisjs/cache/services/main';
import TermsVersionRepository, { TERMS_CACHE_TAG } from '#repositories/terms_version_repository';
import { invalidateTermsValidator } from '#validators/admin/dashboard';
import { DateTime } from 'luxon';
import AiUsageLogRepository from '#repositories/ai_usage_log_repository';
import CreditTransactionRepository from '#repositories/credit_transaction_repository';
import CreditPurchaseRepository from '#repositories/credit_purchase_repository';
import creditsConfig from '#config/credits';

const STATS_WINDOW_DAYS = 30;

@inject()
export default class DashboardController {
    constructor(
        private readonly termsVersionRepository: TermsVersionRepository = new TermsVersionRepository(),
        private readonly usageLogRepository: AiUsageLogRepository = new AiUsageLogRepository(),
        private readonly transactionRepository: CreditTransactionRepository = new CreditTransactionRepository(),
        private readonly purchaseRepository: CreditPurchaseRepository = new CreditPurchaseRepository()
    ) {}

    public async index({ inertia }: HttpContext) {
        const since = DateTime.now().minus({ days: STATS_WINDOW_DAYS });
        const [byAction, topSimulations, movements, revenue] = await Promise.all([
            this.usageLogRepository.marginByAction(since),
            this.usageLogRepository.topSimulationsByCost(since),
            this.transactionRepository.sumByTypeSince(since),
            this.purchaseRepository.revenueSince(since),
        ]);

        // Valeur TTC des crédits débités, au prix catalogue : la marge réelle dépendra de la part de crédits payés.
        const withMargin = byAction.map((row) => {
            const valueEur = row.credits / creditsConfig.creditsPerEuro;
            return { ...row, valueEur, marginEur: valueEur - row.costEur - row.failedCostEur };
        });
        const totals = withMargin.reduce(
            (acc, row) => ({
                calls: acc.calls + row.calls,
                failedCalls: acc.failedCalls + row.failedCalls,
                costEur: acc.costEur + row.costEur + row.failedCostEur,
                valueEur: acc.valueEur + row.valueEur,
            }),
            { calls: 0, failedCalls: 0, costEur: 0, valueEur: 0 }
        );

        return inertia.render('admin/dashboard', {
            stats: {
                windowDays: STATS_WINDOW_DAYS,
                costMultiplier: creditsConfig.costMultiplier,
                byAction: withMargin,
                totals: { ...totals, marginEur: totals.valueEur - totals.costEur },
                movements,
                revenue: { count: revenue.count, amountEur: revenue.amountCents / 100 },
                topSimulations,
            },
        });
    }

    public async invalidateTerms({ request, response, session, i18n }: HttpContext) {
        const { gracePeriodDays, note } = await request.validateUsing(invalidateTermsValidator);
        await this.termsVersionRepository.invalidate({ gracePeriodDays, note });
        await cache.deleteByTag({ tags: [TERMS_CACHE_TAG] });
        session.flash('success', i18n.t('messages.admin.terms.invalidated'));
        return response.redirect().toRoute('admin.dashboard');
    }
}
