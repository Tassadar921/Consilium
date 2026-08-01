export default class HoneypotMiddleware {
    async handle({ request, response, session, i18n }, next, options) {
        if (request.input('website')) {
            session.flash('success', i18n.t(options.flashKey, {}));
            return response.redirect().back();
        }
        await next();
    }
}
