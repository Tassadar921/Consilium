import type { I18n } from '@adonisjs/i18n';
export default class EmailVerificationService {
    static sendVerificationEmail(user: {
        id: string;
        email: string;
        username: string;
    }, i18n: I18n): Promise<void>;
}
