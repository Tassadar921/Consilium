import { type HttpContext } from '@adonisjs/core/http';
import env from '#start/env';
import creditsConfig from '#config/credits';
import legalConfig from '#config/legal';

export default class LegalController {
    public async show({ inertia }: HttpContext) {
        return inertia.render('legal', {
            editorName: env.get('SITE_EDITOR_NAME'),
            editorAddress: legalConfig.editor.address,
            editorSiret: legalConfig.editor.siret,
            vatMention: creditsConfig.vat.applicable ? null : creditsConfig.vat.mention,
            contactEmail: env.get('ADMIN_SENDER_EMAIL'),
        });
    }
}
