import { type HttpContext } from '@adonisjs/core/http';
import logger from '@adonisjs/core/services/logger';
import { DateTime } from 'luxon';
import UserTokenRepository from '#repositories/user_token_repository';
import UserTokenTypeEnum from '#types/enum/user_token_type_enum';
import User from '#models/user';
import { tokenValidator } from '#validators/token';
import CreditService from '#services/credit_service';
import GiftService from '#services/gift_service';

export default class EmailVerificationController {
    constructor(
        private readonly tokenRepository: UserTokenRepository = new UserTokenRepository(),
        private readonly creditService: CreditService = new CreditService(),
        private readonly giftService: GiftService = new GiftService()
    ) {}

    public async show({ request, response, session, auth, i18n }: HttpContext) {
        const qs = await request.validateUsing(tokenValidator, { data: request.qs() }).catch(() => null);
        const token = qs ? await this.tokenRepository.findValid(qs.token, UserTokenTypeEnum.EMAIL_VERIFICATION) : null;

        if (!token) {
            session.flash('error', i18n.t('messages.emailVerification.invalidToken'));
            return response.redirect().toRoute('home');
        }

        try {
            const user = await User.findOrFail(token.userId);
            user.enabled = true;
            user.lastLoginAt = DateTime.now();
            await user.save();

            await this.tokenRepository.consume(qs!.token, UserTokenTypeEnum.EMAIL_VERIFICATION);
            // Un échec du bonus ne doit pas bloquer l'activation du compte.
            const bonus = await this.creditService.grantSignupBonus(user, request.ip()).catch((err) => {
                logger.error({ err, userId: user.id }, 'signup bonus failed');
                return null;
            });
            if (bonus === 'email_already_used' || bonus === 'ip_limit_reached') logger.info({ userId: user.id, reason: bonus }, 'signup bonus withheld');
            const giftCredits = await this.giftService.claimPendingFor(user).catch((err) => {
                logger.error({ err, userId: user.id }, 'gift claim failed');
                return 0;
            });
            await auth.use('web').login(user);

            const withheld = bonus === 'email_already_used' || bonus === 'ip_limit_reached';
            const message = i18n.t(withheld ? 'messages.emailVerification.successWithoutBonus' : 'messages.emailVerification.success');
            session.flash('success', giftCredits ? `${message} ${i18n.t('messages.emailVerification.gifts', { credits: giftCredits })}` : message);
            return response.redirect().toRoute('simulator.index');
        } catch (e) {
            logger.error({ err: e }, 'emailVerification failed');
            session.flash('error', i18n.t('messages.emailVerification.error'));
            return response.redirect().toRoute('home');
        }
    }
}
