import app from '@adonisjs/core/services/app';
import { ExceptionHandler } from '@adonisjs/core/http';
import { errors } from '@adonisjs/limiter';
export default class HttpExceptionHandler extends ExceptionHandler {
    debug = !app.inProduction;
    renderStatusPages = app.inProduction;
    statusPages = {
        '404': (_, { inertia }) => inertia.render('errors/not_found', {}),
        '500..599': (_, { inertia }) => inertia.render('errors/server_error', {}),
    };
    async handle(error, ctx) {
        if (error instanceof errors.E_TOO_MANY_REQUESTS) {
            ctx.session.flash('error', ctx.i18n.t('messages.tooManyRequests', {}));
            return ctx.response.redirect().back();
        }
        return super.handle(error, ctx);
    }
    async report(error, ctx) {
        return super.report(error, ctx);
    }
}
