import BaseRepository from '#repositories/base/base_repository';
import User from '#models/user';
import UserRoleEnum from '#types/enum/user_role_enum';
import { DateTime } from 'luxon';
export default class UserRepository extends BaseRepository {
    constructor() {
        super(User);
    }
    async paginate(params) {
        const { page, perPage, sort, dir, search } = params;
        const allowedSorts = {
            username: 'username',
            email: 'email',
            createdAt: 'created_at',
        };
        const sortColumn = allowedSorts[sort] ?? 'created_at';
        const q = User.query().orderBy(sortColumn, dir);
        if (search) {
            q.where((builder) => {
                builder.whereILike('username', `%${search}%`).orWhereILike('email', `%${search}%`);
            });
        }
        return q.paginate(page, perPage);
    }
    async findOrFail(id) {
        return User.findOrFail(id);
    }
    async create(data) {
        return User.create({
            username: data.username,
            email: data.email,
            password: data.password,
            role: UserRoleEnum.USER,
            enabled: false,
            acceptedTermsAt: data.acceptedTerms ? DateTime.now() : null,
        });
    }
    async update(id, data) {
        const user = await User.findOrFail(id);
        user.username = data.username;
        user.role = data.role;
        user.enabled = data.enabled;
        await user.save();
        return user;
    }
}
