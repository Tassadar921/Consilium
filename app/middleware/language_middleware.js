import { I18n } from '@adonisjs/i18n';
import i18nManager from '@adonisjs/i18n/services/main';
import { RequestValidator } from '@adonisjs/core/http';
export default class LanguageMiddleware {
    static {
        RequestValidator.messagesProvider = (ctx) => {
            return ctx.i18n.createMessagesProvider();
        };
    }
    async handle(ctx, next) {
        ctx.i18n = i18nManager.locale('fr');
        ctx.containerResolver.bindValue(I18n, ctx.i18n);
        await next();
    }
}
