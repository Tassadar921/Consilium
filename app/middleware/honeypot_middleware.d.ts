import type { HttpContext } from '@adonisjs/core/http';
import type { NextFn } from '@adonisjs/core/types/http';
export default class HoneypotMiddleware {
    handle({ request, response, session, i18n }: HttpContext, next: NextFn, options: {
        flashKey: string;
    }): Promise<void>;
}
