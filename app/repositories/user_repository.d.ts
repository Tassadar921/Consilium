import BaseRepository from '#repositories/base/base_repository';
import User from '#models/user';
import UserRoleEnum from '#types/enum/user_role_enum';
export default class UserRepository extends BaseRepository<typeof User> {
    constructor();
    paginate(params: {
        page: number;
        perPage: number;
        sort: string;
        dir: 'asc' | 'desc';
        search?: string;
    }): Promise<import("@adonisjs/lucid/types/model").ModelPaginatorContract<User>>;
    findOrFail(id: string): Promise<User>;
    create(data: {
        username: string;
        email: string;
        password: string;
        acceptedTerms?: boolean;
    }): Promise<User>;
    update(id: string, data: {
        username: string;
        role: UserRoleEnum;
        enabled: boolean;
    }): Promise<User>;
}
