import { BaseSchema } from '@adonisjs/lucid/schema';
import creditsConfig from '#config/credits';
import CreditTransactionTypeEnum from '#types/enum/credit_transaction_type_enum';
import { canonicalEmail, hashIdentifier } from '#helpers/abuse_helper';

/**
 * Les comptes déjà vérifiés n'auront jamais l'occasion de recevoir le bonus d'inscription
 * (versé à la vérification de l'email) : on le leur crédite une fois ici, une seule fois par personne.
 */
export default class extends BaseSchema {
    async up(): Promise<void> {
        this.defer(async (db) => {
            const users: { id: string; email: string; credit_balance: number }[] = await db
                .from('users')
                .where('enabled', true)
                .whereNotExists((q) => q.from('credit_transactions').whereRaw('credit_transactions.user_id = users.id').where('type', CreditTransactionTypeEnum.SIGNUP_BONUS))
                .orderBy('created_at', 'asc')
                .select('id', 'email', 'credit_balance');

            const seen = new Set<string>();
            for (const user of users) {
                const emailHash = hashIdentifier(canonicalEmail(user.email));
                if (seen.has(emailHash)) continue;
                seen.add(emailHash);

                const balanceAfter = user.credit_balance + creditsConfig.signupBonus;
                await db.from('users').where('id', user.id).update({ credit_balance: balanceAfter });
                await db.table('signup_bonus_claims').insert({ user_id: user.id, email_hash: emailHash, created_at: new Date() });
                await db.table('credit_transactions').insert({
                    user_id: user.id,
                    type: CreditTransactionTypeEnum.SIGNUP_BONUS,
                    amount: creditsConfig.signupBonus,
                    balance_after: balanceAfter,
                    description: 'Crédits de bienvenue',
                    created_at: new Date(),
                });
            }
        });
    }

    async down(): Promise<void> {
        // Données uniquement : la suppression des tables lors du rollback suffit.
    }
}
