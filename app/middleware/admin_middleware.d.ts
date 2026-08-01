import type { HttpContext } from '@adonisjs/core/http';
import type { NextFn } from '@adonisjs/core/types/http';
export default class AdminMiddleware {
    handle({ auth, response }: HttpContext, next: NextFn): Promise<any>;
}
