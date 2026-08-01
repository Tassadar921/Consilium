import { HttpContext } from '@adonisjs/core/http';
export default class TermsController {
    show({ inertia }: HttpContext): Promise<string | import("@adonisjs/inertia/types").PageObject<never>>;
    accept({ auth, response }: HttpContext): Promise<void>;
}
