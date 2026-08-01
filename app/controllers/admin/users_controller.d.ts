import { HttpContext } from '@adonisjs/core/http';
import UserRepository from '#repositories/user_repository';
export default class UsersController {
    private readonly userRepository;
    constructor(userRepository?: UserRepository);
    index({ inertia, request }: HttpContext): Promise<string | import("@adonisjs/inertia/types").PageObject<never>>;
    show({ inertia, params }: HttpContext): Promise<string | import("@adonisjs/inertia/types").PageObject<never>>;
    exportData({ params, response }: HttpContext): Promise<void>;
    update({ request, params, response, session, i18n }: HttpContext): Promise<void>;
}
