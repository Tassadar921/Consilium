import { type HttpContext } from '@adonisjs/core/http';
import env from '#start/env';
import creditsConfig from '#config/credits';

export default class LegalController {
    public async show({ inertia }: HttpContext) {
        return inertia.render('legal', {
            editorName: env.get('SITE_EDITOR_NAME'),
            editorAddress: env.get('SITE_EDITOR_ADDRESS'),
            editorSiret: env.get('SITE_EDITOR_SIRET'),
            vatMention: creditsConfig.vat.applicable ? null : creditsConfig.vat.mention,
            contactEmail: env.get('ADMIN_SENDER_EMAIL'),
        });
    }
}
