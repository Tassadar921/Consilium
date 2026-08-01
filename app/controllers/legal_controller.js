import env from '#start/env';
export default class LegalController {
    async show({ inertia }) {
        return inertia.render('legal', { editorName: env.get('SITE_EDITOR_NAME'), contactEmail: env.get('ADMIN_SENDER_EMAIL') });
    }
}
