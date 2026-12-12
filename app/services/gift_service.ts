import db from '@adonisjs/lucid/services/db';
import type { TransactionClientContract } from '@adonisjs/lucid/types/database';
import mail from '@adonisjs/mail/services/main';
import router from '@adonisjs/core/services/router';
import logger from '@adonisjs/core/services/logger';
import i18nManager from '@adonisjs/i18n/services/main';
import { DateTime } from 'luxon';
import env from '#start/env';
import creditsConfig from '#config/credits';
import type CreditGift from '#models/credit_gift';
import CreditGiftRepository from '#repositories/credit_gift_repository';
import UserRepository from '#repositories/user_repository';
import CreditService from '#services/credit_service';
import CreditTransactionTypeEnum from '#types/enum/credit_transaction_type_enum';
import CreditGiftStatusEnum from '#types/enum/credit_gift_status_enum';
import { canonicalEmail } from '#helpers/abuse_helper';

export class GiftError extends Error {
    constructor(readonly code: 'self_gift' | 'daily_limit') {
        super(code);
    }
}

export type CreateGiftParams = {
    buyer: { id: string; email: string; username: string };
    recipientEmail: string;
    amount: number;
    message?: string | null;
    paymentReference?: string | null;
};

/**
 * Crédits offerts à une autre personne. Le cadeau naît d'un paiement confirmé (webhook Stripe) :
 * livré tout de suite si le destinataire a un compte actif, sinon gardé en attente jusqu'à la vérification
 * de son email, et rendu à l'acheteur s'il n'est pas réclamé à temps.
 * L'acheteur reçoit toujours la même réponse, que l'adresse ait un compte ou non.
 */
export default class GiftService {
    constructor(
        private readonly giftRepository: CreditGiftRepository = new CreditGiftRepository(),
        private readonly userRepository: UserRepository = new UserRepository(),
        private readonly creditService: CreditService = new CreditService()
    ) {}

    /** À vérifier avant d'ouvrir un paiement pour un cadeau. */
    async assertCanGift(buyer: { id: string; email: string }, recipientEmail: string): Promise<void> {
        if (canonicalEmail(recipientEmail) === canonicalEmail(buyer.email)) throw new GiftError('self_gift');
        const sentToday = await this.giftRepository.countByBuyerSince(buyer.id, DateTime.now().minus({ hours: 24 }));
        if (sentToday >= creditsConfig.gifts.maxPerBuyerPerDay) throw new GiftError('daily_limit');
    }

    /** Appelé une fois le paiement confirmé : le contrôle du plafond a eu lieu avant le paiement, il n'est pas refait ici. */
    async createGift(params: CreateGiftParams): Promise<CreditGift> {
        const gift = await this.recordGift(params);
        await this.deliverGift(gift, params.buyer);
        return gift;
    }

    /** Enregistre le cadeau en attente, éventuellement dans la transaction du paiement qui le finance. */
    async recordGift(params: CreateGiftParams, trx?: TransactionClientContract): Promise<CreditGift> {
        return this.giftRepository.create(
            {
                buyerUserId: params.buyer.id,
                recipientEmail: params.recipientEmail.trim(),
                amount: params.amount,
                message: params.message?.trim().slice(0, creditsConfig.gifts.messageMaxLength) || null,
                status: CreditGiftStatusEnum.PENDING,
                paymentReference: params.paymentReference ?? null,
                expiresAt: DateTime.now().plus({ months: creditsConfig.gifts.expiryMonths }),
            },
            trx
        );
    }

    /** Verse le cadeau si le destinataire a déjà un compte actif, sinon l'invite à en créer un ; prévient le destinataire. */
    async deliverGift(gift: CreditGift, buyer: { username: string }): Promise<void> {
        const recipientEmail = gift.recipientEmail;
        if (!recipientEmail) return;

        const recipient = await this.userRepository.findByEmailInsensitive(recipientEmail);
        if (recipient?.enabled) {
            await this.claimPendingFor(recipient);
            await this.notify(recipientEmail, 'received', { amount: gift.amount, buyer: buyer.username, quote: gift.message, ctaUrl: this.url('simulator.index') });
        } else {
            await this.notify(recipientEmail, 'invitation', {
                amount: gift.amount,
                buyer: buyer.username,
                quote: gift.message,
                ctaUrl: this.url('register'),
                expiresAt: gift.expiresAt.setLocale('fr').toLocaleString(DateTime.DATE_FULL),
            });
        }
    }

    /** Verse au compte tous les cadeaux en attente pour son adresse (appelé à la vérification de l'email). Renvoie le total versé. */
    async claimPendingFor(user: { id: string; email: string }): Promise<number> {
        return db.transaction(async (trx) => {
            const gifts = await this.giftRepository.findPendingForEmail(user.email, trx);
            if (!gifts.length) return 0;

            await this.userRepository.lockForUpdate(user.id, trx);
            let total = 0;
            for (const gift of gifts) {
                await this.creditService.applyMovement(trx, user.id, gift.amount, CreditTransactionTypeEnum.GIFT_RECEIVED, { description: 'Cadeau reçu', metadata: { giftId: gift.id } });
                gift.useTransaction(trx);
                gift.merge({ status: CreditGiftStatusEnum.CLAIMED, recipientUserId: user.id, claimedAt: DateTime.now(), recipientEmail: null });
                await gift.save();
                total += gift.amount;
            }
            return total;
        });
    }

    /** Tâche quotidienne : les cadeaux expirés reviennent à l'acheteur. */
    async returnExpired(): Promise<{ returned: number; lost: number }> {
        let returned = 0;
        let lost = 0;

        for (const expired of await this.giftRepository.findExpiredPending()) {
            const outcome = await db.transaction(async (trx) => {
                const gift = await this.giftRepository.lockById(expired.id, trx);
                if (!gift || gift.status !== CreditGiftStatusEnum.PENDING) return null;

                const recipientEmail = gift.recipientEmail;
                if (gift.buyerUserId) {
                    await this.userRepository.lockForUpdate(gift.buyerUserId, trx);
                    await this.creditService.applyMovement(trx, gift.buyerUserId, gift.amount, CreditTransactionTypeEnum.GIFT_RETURNED, {
                        description: 'Cadeau non réclamé',
                        metadata: { giftId: gift.id },
                    });
                }
                gift.useTransaction(trx);
                gift.merge({ status: CreditGiftStatusEnum.RETURNED, returnedAt: DateTime.now(), recipientEmail: null });
                await gift.save();
                return { buyerUserId: gift.buyerUserId, amount: gift.amount, recipientEmail };
            });

            if (!outcome) continue;
            if (!outcome.buyerUserId) {
                lost++;
                continue;
            }
            returned++;
            const buyer = await this.userRepository.find(outcome.buyerUserId);
            if (buyer) await this.notify(buyer.email, 'returned', { amount: outcome.amount, recipient: outcome.recipientEmail ?? '', username: buyer.username, ctaUrl: this.url('simulator.index') });
        }

        return { returned, lost };
    }

    private async notify(to: string, kind: 'received' | 'invitation' | 'returned', data: Record<string, string | number | null>): Promise<void> {
        const i18n = i18nManager.locale('fr');
        const key = `messages.mail.gift.${kind}`;
        try {
            await mail.send((message) => {
                message
                    .to(to)
                    .from(env.get('NOREPLY_SENDER_EMAIL'), 'Consilium')
                    .subject(i18n.t(`${key}.subject`, data))
                    .htmlView('emails/gift', {
                        greeting: i18n.t(`${key}.greeting`, data),
                        paragraphs: [i18n.t(`${key}.body1`, data), i18n.t(`${key}.body2`, data)],
                        quote: data.quote ?? null,
                        ctaLabel: i18n.t(`${key}.cta`),
                        ctaUrl: data.ctaUrl,
                        footer: i18n.t('messages.mail.gift.footer'),
                        legalUrl: this.url('legal.show'),
                        footerPrivacy: i18n.t('messages.mail.footerPrivacy'),
                    });
            });
        } catch (err) {
            // Le cadeau est déjà enregistré : un email raté ne doit pas faire échouer l'opération.
            logger.error({ err, kind }, 'gift email failed');
        }
    }

    private url(route: string): string {
        return `${env.get('APP_URL')}${router.makeUrl(route)}`;
    }
}
