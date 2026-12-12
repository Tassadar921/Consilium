import { type HttpContext } from '@adonisjs/core/http';
import logger from '@adonisjs/core/services/logger';
import UserRepository from '#repositories/user_repository';
import UserTransformer from '#transformers/user_transformer';
import { adjustCreditsValidator, indexUserValidator, updateUserValidator } from '#validators/admin/users';
import CreditService from '#services/credit_service';
import CreditTransactionRepository from '#repositories/credit_transaction_repository';
import AiUsageLogRepository from '#repositories/ai_usage_log_repository';
import UserDataExportService from '#services/user_data_export_service';

export default class UsersController {
    constructor(
        private readonly userRepository: UserRepository = new UserRepository(),
        private readonly exportService: UserDataExportService = new UserDataExportService(),
        private readonly creditService: CreditService = new CreditService(),
        private readonly transactionRepository: CreditTransactionRepository = new CreditTransactionRepository(),
        private readonly usageLogRepository: AiUsageLogRepository = new AiUsageLogRepository()
    ) {}

    public async index({ inertia, request }: HttpContext) {
        const { page, sort, dir, search } = await request.validateUsing(indexUserValidator);

        const currentSort = sort ?? 'createdAt';
        const currentDir = dir ?? 'desc';
        const currentPage = page ?? 1;

        const users = await this.userRepository.paginate({
            page: currentPage,
            perPage: 20,
            sort: currentSort,
            dir: currentDir,
            search,
        });

        return inertia.render('admin/users/index', {
            users: users.all().map((u) => new UserTransformer(u).toObject()),
            meta: {
                total: users.total,
                currentPage: users.currentPage,
                lastPage: users.lastPage,
                perPage: users.perPage,
            },
            filters: { search: search ?? '', sort: currentSort, dir: currentDir },
        });
    }

    public async show({ inertia, params }: HttpContext) {
        const user = await this.userRepository.findOrFail(params.id);
        const [transactions, usage] = await Promise.all([this.transactionRepository.findByUser(user.id, 50), this.usageLogRepository.summaryForUser(user.id)]);

        // « member » et non « user » : « user » est la prop partagée de l'admin connecté et serait écrasée.
        return inertia.render('admin/users/show', {
            member: new UserTransformer(user).toObject(),
            credits: {
                balance: user.creditBalance,
                usage,
                transactions: transactions.map((tx) => ({
                    id: tx.id,
                    date: tx.createdAt.toISO()!,
                    type: tx.type,
                    amount: tx.amount,
                    balanceAfter: tx.balanceAfter,
                    description: tx.description,
                })),
            },
        });
    }

    public async adjustCredits({ request, params, response, session, auth, i18n }: HttpContext) {
        const user = await this.userRepository.findOrFail(params.id);
        const { amount, reason } = await request.validateUsing(adjustCreditsValidator);
        if (amount === 0) {
            session.flash('error', i18n.t('messages.admin.users.credits.zero'));
            return response.redirect().back();
        }

        try {
            const balance = await this.creditService.adminAdjust(user.id, amount, reason, auth.user!.id);
            session.flash('success', i18n.t('messages.admin.users.credits.success', { amount, balance }));
        } catch (e) {
            logger.error({ err: e, userId: user.id }, 'users.adjustCredits failed');
            session.flash('error', i18n.t('messages.admin.users.credits.error'));
        }

        return response.redirect().back();
    }

    public async exportData({ params, response }: HttpContext) {
        const user = await this.userRepository.findOrFail(params.id);

        const data = await this.exportService.build(user);
        const filename = this.exportService.filename(user);
        response.header('Content-Disposition', `attachment; filename="${filename}"`);
        response.header('Content-Type', 'application/json');
        return response.send(JSON.stringify(data, null, 2));
    }

    public async update({ request, params, response, session, i18n }: HttpContext) {
        const data = await request.validateUsing(updateUserValidator);

        try {
            await this.userRepository.update(params.id, data);
            session.flash('success', i18n.t('messages.admin.users.update.success'));
        } catch (e) {
            logger.error({ err: e }, 'users.update failed');
            session.flash('error', i18n.t('messages.admin.users.update.error'));
        }

        return response.redirect().back();
    }
}
