import { HttpContext } from '@adonisjs/core/http';
export default class LegalController {
    show({ inertia }: HttpContext): Promise<string | import("@adonisjs/inertia/types").PageObject<never>>;
}
