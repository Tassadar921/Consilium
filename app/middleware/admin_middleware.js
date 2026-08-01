import UserRoleEnum from '#types/enum/user_role_enum';
export default class AdminMiddleware {
    async handle({ auth, response }, next) {
        if (auth.user?.role !== UserRoleEnum.ADMIN) {
            return response.redirect().toRoute('simulator.index');
        }
        return next();
    }
}
