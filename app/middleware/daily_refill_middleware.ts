import type { HttpContext } from '@adonisjs/core/http';
import type { NextFn } from '@adonisjs/core/types/http';
import logger from '@adonisjs/core/services/logger';
import CreditService from '#services/credit_service';

/**
 * Applique la recharge quotidienne dès que le joueur ouvre le simulateur : déclenchée par une action,
 * elle serait inaccessible à un joueur bloqué (boutons désactivés à solde nul).
 */
export default class DailyRefillMiddleware {
    async handle(ctx: HttpContext, next: NextFn) {
        const user = ctx.auth.user;
        if (user) {
            try {
                const refill = await new CreditService().applyDailyRefill(user);
                if (refill) {
                    user.creditBalance = refill.balance;
                    ctx.creditNotice = ctx.i18n.t('messages.credits.dailyRefill', { granted: refill.granted, balance: refill.balance });
                }
            } catch (err) {
                // La recharge est un geste commercial : son échec ne doit pas empêcher de jouer.
                logger.error({ err, userId: user.id }, 'daily refill failed');
            }
        }

        return next();
    }
}

declare module '@adonisjs/core/http' {
    export interface HttpContext {
        /** Message ponctuel sur les crédits, affiché comme un flash de succès sur la page rendue. */
        creditNotice?: string;
    }
}
