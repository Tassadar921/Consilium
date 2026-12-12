import db from '@adonisjs/lucid/services/db';
import redis from '@adonisjs/redis/services/main';
import logger from '@adonisjs/core/services/logger';
import { DateTime } from 'luxon';
import type { TransactionClientContract } from '@adonisjs/lucid/types/database';
import creditsConfig from '#config/credits';
import { computeUsageCost, type TokenUsage } from '#helpers/credit_pricing_helper';
import UserRepository from '#repositories/user_repository';
import CreditTransactionRepository from '#repositories/credit_transaction_repository';
import AiUsageLogRepository from '#repositories/ai_usage_log_repository';
import ExchangeRateService from '#services/exchange_rate_service';
import SignupBonusClaimRepository from '#repositories/signup_bonus_claim_repository';
import { canonicalEmail, hashIdentifier } from '#helpers/abuse_helper';
import CreditTransactionTypeEnum from '#types/enum/credit_transaction_type_enum';
import type AiActionEnum from '#types/enum/ai_action_enum';

export type RecordUsageParams = {
    userId: string;
    simulationId: string | null;
    action: AiActionEnum;
    model: string;
    usage: TokenUsage;
    /** Faux pour un appel raté (réponse inexploitable, erreur) : le coût est journalisé mais pas facturé au joueur. */
    charge: boolean;
};

/** Résultat de l'attribution du bonus d'inscription. */
export type SignupBonusOutcome = 'granted' | 'already_granted' | 'email_already_used' | 'ip_limit_reached';

export type CreditCharge = {
    charged: number;
    /** Nouveau solde, ou null si rien n'a été débité. */
    balance: number | null;
};

export default class CreditService {
    constructor(
        private readonly userRepository: UserRepository = new UserRepository(),
        private readonly transactionRepository: CreditTransactionRepository = new CreditTransactionRepository(),
        private readonly usageLogRepository: AiUsageLogRepository = new AiUsageLogRepository(),
        private readonly exchangeRateService: ExchangeRateService = new ExchangeRateService(),
        private readonly claimRepository: SignupBonusClaimRepository = new SignupBonusClaimRepository()
    ) {}

    /** Un joueur ne peut lancer qu'une action IA à la fois : sinon plusieurs onglets permettraient de creuser le solde négatif. */
    async acquireActionLock(userId: string): Promise<boolean> {
        const result = await redis.set(this.lockKey(userId), '1', 'EX', creditsConfig.actionLockTtlSeconds, 'NX');
        return result === 'OK';
    }

    async releaseActionLock(userId: string): Promise<void> {
        await redis.del(this.lockKey(userId));
    }

    /** Journalise la consommation réelle d'un appel Claude et, si demandé, débite le joueur. Le solde peut devenir négatif. */
    async recordUsage(params: RecordUsageParams): Promise<CreditCharge> {
        const usdToEur = await this.exchangeRateService.usdToEur();
        const { costMicroUsd, credits, knownModel } = computeUsageCost(params.model, params.usage, usdToEur);
        if (!knownModel) logger.warn({ model: params.model }, 'Modèle absent de la grille tarifaire : tarif de repli appliqué');

        const charged = params.charge ? credits : 0;

        return db.transaction(async (trx) => {
            const log = await this.usageLogRepository.create(
                {
                    userId: params.userId,
                    simulationId: params.simulationId,
                    action: params.action,
                    model: params.model,
                    inputTokens: params.usage.input_tokens,
                    outputTokens: params.usage.output_tokens,
                    cacheCreationInputTokens: params.usage.cache_creation_input_tokens ?? 0,
                    cacheReadInputTokens: params.usage.cache_read_input_tokens ?? 0,
                    costMicroUsd,
                    usdToEur,
                    creditsCharged: charged,
                    succeeded: params.charge,
                },
                trx
            );

            if (!charged) return { charged: 0, balance: null };

            const balance = await this.applyMovement(trx, params.userId, -charged, CreditTransactionTypeEnum.CONSUMPTION, { aiUsageLogId: log.id });
            return { charged, balance };
        });
    }

    /**
     * Verse le bonus d'inscription, une seule fois par personne : une adresse (alias compris) ne le reçoit qu'une fois,
     * même après suppression et recréation du compte, et une même IP ne peut en déclencher qu'un nombre limité.
     */
    async grantSignupBonus(user: { id: string; email: string }, ip: string | null = null): Promise<SignupBonusOutcome> {
        const emailHash = hashIdentifier(canonicalEmail(user.email));
        const ipHash = ip ? hashIdentifier(ip) : null;

        try {
            return await db.transaction(async (trx) => {
                await this.userRepository.lockForUpdate(user.id, trx);
                if (await this.transactionRepository.existsForUser(user.id, CreditTransactionTypeEnum.SIGNUP_BONUS, trx)) return 'already_granted';
                if (await this.claimRepository.existsForEmailHash(emailHash, trx)) return 'email_already_used';
                if (ipHash && (await this.claimRepository.countRecentForIp(ipHash, trx)) >= creditsConfig.signupBonusMaxPerIp) return 'ip_limit_reached';

                await this.claimRepository.create({ userId: user.id, emailHash, ipHash }, trx);
                await this.applyMovement(trx, user.id, creditsConfig.signupBonus, CreditTransactionTypeEnum.SIGNUP_BONUS, { description: 'Crédits de bienvenue' });
                return 'granted';
            });
        } catch (err) {
            // Deux comptes alias activés au même instant : l'index unique sur l'empreinte départage.
            if ((err as { code?: string }).code === '23505') return 'email_already_used';
            throw err;
        }
    }

    /** Crédit (montant positif) ou retrait (négatif) manuel par un administrateur, motif obligatoire et auteur tracé. */
    async adminAdjust(userId: string, amount: number, reason: string, adminId: string): Promise<number> {
        return db.transaction(async (trx) => {
            await this.userRepository.lockForUpdate(userId, trx);
            return this.applyMovement(trx, userId, amount, CreditTransactionTypeEnum.ADMIN_GRANT, { description: reason, metadata: { adminId } });
        });
    }

    /**
     * Recharge quotidienne : si le solde est sous le plancher et qu'aucune recharge n'a eu lieu aujourd'hui
     * (fuseau de config/credits.ts), il est remonté au plancher. Renvoie le montant versé, ou null.
     */
    async applyDailyRefill(user: { id: string; creditBalance: number }): Promise<{ granted: number; balance: number } | null> {
        const { floor, timezone } = creditsConfig.dailyRefill;
        if (user.creditBalance >= floor) return null;

        const today = DateTime.now().setZone(timezone);
        const doneKey = `credits:daily-refill:${user.id}:${today.toISODate()}`;
        if (await redis.exists(doneKey)) return null;

        const result = await db.transaction(async (trx) => {
            await this.userRepository.lockForUpdate(user.id, trx);
            if (await this.transactionRepository.existsForUserSince(user.id, CreditTransactionTypeEnum.DAILY_REFILL, today.startOf('day'), trx)) return null;

            const balance = await this.userRepository.getCreditBalance(user.id, trx);
            if (balance >= floor) return null;

            const granted = floor - balance;
            const newBalance = await this.applyMovement(trx, user.id, granted, CreditTransactionTypeEnum.DAILY_REFILL, { description: 'Recharge quotidienne' });
            return { granted, balance: newBalance };
        });

        // Évite de rouvrir une transaction à chaque page tant que la journée n'est pas finie.
        if (result || user.creditBalance < floor) await redis.set(doneKey, '1', 'EX', 26 * 3600);
        return result;
    }

    /**
     * Met à jour le solde et inscrit le mouvement au registre, dans la transaction fournie.
     * Public pour les services qui composent leurs propres transactions (cadeaux, paiements).
     */
    async applyMovement(
        trx: TransactionClientContract,
        userId: string,
        amount: number,
        type: CreditTransactionTypeEnum,
        extra: { aiUsageLogId?: string; description?: string; metadata?: Record<string, unknown> } = {}
    ): Promise<number> {
        const balance = await this.userRepository.adjustCreditBalance(userId, amount, trx);

        await this.transactionRepository.create(
            {
                userId,
                type,
                amount,
                balanceAfter: balance,
                aiUsageLogId: extra.aiUsageLogId ?? null,
                description: extra.description ?? null,
                metadata: extra.metadata ?? null,
            },
            trx
        );

        return balance;
    }

    private lockKey(userId: string): string {
        return `credits:action-lock:${userId}`;
    }
}
