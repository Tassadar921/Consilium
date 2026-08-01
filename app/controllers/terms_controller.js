import { DateTime } from 'luxon';
import env from '#start/env';
export default class TermsController {
    async show({ inertia }) {
        return inertia.render('terms', { contactEmail: env.get('ADMIN_SENDER_EMAIL') });
    }
    async accept({ auth, response }) {
        const user = auth.user;
        user.acceptedTermsAt = DateTime.now();
        await user.save();
        return response.redirect().back();
    }
}
