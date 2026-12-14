import BaseRepository from '#repositories/base/base_repository';
import User from '#models/user';
import UserRoleEnum from '#types/enum/user_role_enum';
import { DateTime } from 'luxon';
import type { TransactionClientContract } from '@adonisjs/lucid/types/database';

export default class UserRepository extends BaseRepository<typeof User> {
    constructor() {
        super(User);
    }

    public async paginate(params: { page: number; perPage: number; sort: string; dir: 'asc' | 'desc'; search?: string }) {
        const { page, perPage, sort, dir, search } = params;
        const allowedSorts: Record<string, string> = {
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

    public async findOrFail(id: string): Promise<User> {
        return User.findOrFail(id);
    }

    public async create(data: { username: string; email: string; password: string; acceptedTerms?: boolean }): Promise<User> {
        return User.create({
            username: data.username,
            email: data.email,
            password: data.password,
            role: UserRoleEnum.USER,
            enabled: false,
            acceptedTermsAt: data.acceptedTerms ? DateTime.now() : null,
        });
    }

    public async update(id: string, data: { username: string; role: UserRoleEnum; enabled: boolean }): Promise<User> {
        const user = await User.findOrFail(id);
        user.username = data.username;
        user.role = data.role;
        user.enabled = data.enabled;
        await user.save();
        return user;
    }

    /** Indicateurs affichés en haut de la simulation ; null rétablit la sélection par défaut. */
    public async updateVisibleIndicators(userId: string, keys: string[] | null): Promise<void> {
        await User.query().where('id', userId).update({ visible_indicators: keys });
    }

    public async findByEmailInsensitive(email: string): Promise<User | null> {
        return User.query().whereRaw('LOWER(email) = ?', [email.trim().toLowerCase()]).first();
    }

    /** Verrouille la ligne de l'utilisateur jusqu'à la fin de la transaction (sérialise les opérations sur son solde). */
    public async lockForUpdate(userId: string, trx: TransactionClientContract): Promise<void> {
        await trx.rawQuery('SELECT id FROM users WHERE id = ? FOR UPDATE', [userId]);
    }

    public async getCreditBalance(userId: string, trx: TransactionClientContract): Promise<number> {
        const result = await trx.rawQuery('SELECT credit_balance FROM users WHERE id = ?', [userId]);
        if (!result.rows.length) throw new Error(`User ${userId} not found`);
        return Number(result.rows[0].credit_balance);
    }

    /** Ajoute `delta` (négatif pour un débit) au solde de crédits, de façon atomique, et renvoie le nouveau solde. */
    public async adjustCreditBalance(userId: string, delta: number, trx: TransactionClientContract): Promise<number> {
        const result = await trx.rawQuery('UPDATE users SET credit_balance = credit_balance + ?, updated_at = NOW() WHERE id = ? RETURNING credit_balance', [delta, userId]);
        if (!result.rows.length) throw new Error(`User ${userId} not found`);
        return Number(result.rows[0].credit_balance);
    }
}
