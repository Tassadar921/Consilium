import { I18n } from '@adonisjs/i18n';
import type { NextFn } from '@adonisjs/core/types/http';
import { type HttpContext } from '@adonisjs/core/http';
export default class LanguageMiddleware {
    handle(ctx: HttpContext, next: NextFn): Promise<void>;
}
declare module '@adonisjs/core/http' {
    interface HttpContext {
        i18n: I18n;
    }
}
