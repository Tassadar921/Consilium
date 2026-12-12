import type { ApplicationService } from '@adonisjs/core/types';
import logger from '@adonisjs/core/services/logger';

function scheduleDailyAt(hour: number, task: () => Promise<void>): void {
    const now = new Date();
    const next = new Date();
    next.setHours(hour, 0, 0, 0);
    if (next <= now) next.setDate(next.getDate() + 1);

    setTimeout(() => {
        task();
        setInterval(task, 24 * 60 * 60 * 1000);
    }, next.getTime() - now.getTime());
}

export default class CronProvider {
    constructor(protected app: ApplicationService) {}

    async ready() {
        // Only run scheduled tasks in the HTTP server process, not in Ace commands
        if (this.app.getEnvironment() !== 'web') return;

        scheduleDailyAt(3, async () => {
            logger.info('cron: starting inactive account cleanup');
            try {
                const { default: InactiveAccountService } = await import('#services/inactive_account_service');
                await InactiveAccountService.runCleanup();
            } catch (e) {
                logger.error({ err: e }, 'cron: inactive account cleanup failed');
            }

            try {
                const { default: SignupBonusClaimRepository } = await import('#repositories/signup_bonus_claim_repository');
                const purged = await new SignupBonusClaimRepository().purgeExpired();
                logger.info(purged, 'cron: expired signup bonus fingerprints purged');
            } catch (e) {
                logger.error({ err: e }, 'cron: signup bonus fingerprint purge failed');
            }

            try {
                const { default: PurchaseService } = await import('#services/purchase_service');
                const result = await new PurchaseService().reconcileRecentEvents();
                logger.info(result, 'cron: stripe events reconciled');
            } catch (e) {
                logger.error({ err: e }, 'cron: stripe reconciliation failed');
            }

            try {
                const { default: CreditPurchaseRepository } = await import('#repositories/credit_purchase_repository');
                const { DateTime } = await import('luxon');
                const purged = await new CreditPurchaseRepository().purgeAbandoned(DateTime.now().minus({ days: 7 }));
                logger.info({ purged }, 'cron: abandoned checkouts purged');
            } catch (e) {
                logger.error({ err: e }, 'cron: abandoned checkout purge failed');
            }

            try {
                const { default: GiftService } = await import('#services/gift_service');
                const result = await new GiftService().returnExpired();
                logger.info(result, 'cron: expired gifts returned to buyers');
            } catch (e) {
                logger.error({ err: e }, 'cron: expired gift return failed');
            }
        });

        logger.info('cron: scheduled inactive account cleanup and fingerprint purge at 03:00 daily');
    }
}
