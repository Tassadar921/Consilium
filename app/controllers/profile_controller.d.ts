import { HttpContext } from '@adonisjs/core/http';
export default class ProfileController {
    show({ inertia, auth }: HttpContext): Promise<string | import("@adonisjs/inertia/types").PageObject<never>>;
    exportData({ auth, response }: HttpContext): Promise<void>;
    update({ request, auth, response, session, i18n }: HttpContext): Promise<void>;
    destroy({ auth, response, session, i18n }: HttpContext): Promise<void>;
    sendPasswordReset({ auth, response, session, i18n }: HttpContext): Promise<void>;
}
