import { HttpContext } from '@adonisjs/core/http';
import UserRepository from '#repositories/user_repository';
export default class RegisterController {
    private readonly userRepository;
    constructor(userRepository?: UserRepository);
    show({ inertia, session }: HttpContext): Promise<string | import("@adonisjs/inertia/types").PageObject<never>>;
    store({ request, response, session, i18n }: HttpContext): Promise<void>;
}
