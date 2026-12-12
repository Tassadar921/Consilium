import db from '@adonisjs/lucid/services/db';
import type User from '#models/user';
import CreditTransactionRepository from '#repositories/credit_transaction_repository';
import CreditTransactionTypeEnum from '#types/enum/credit_transaction_type_enum';

/**
 * Mouvements conservés après suppression du compte, détachés de l'utilisateur :
 * pièces comptables à garder 10 ans (art. L123-22 du Code de commerce).
 */
const RETAINED_TRANSACTION_TYPES = [CreditTransactionTypeEnum.PURCHASE, CreditTransactionTypeEnum.REFUND];

/**
 * Suppression définitive d'un compte. Les clés étrangères font le reste :
 * - simulations, tours, annonces et jetons : supprimés (cascade) ;
 * - journaux de consommation IA : conservés anonymisés pour les statistiques (user_id → null) ;
 * - empreintes de bonus d'inscription : conservées détachées, pour empêcher de toucher le bonus à nouveau en recréant un compte.
 */
export default class AccountDeletionService {
    constructor(private readonly transactionRepository: CreditTransactionRepository = new CreditTransactionRepository()) {}

    async delete(user: User): Promise<void> {
        await db.transaction(async (trx) => {
            await this.transactionRepository.deleteForUserExcept(user.id, RETAINED_TRANSACTION_TYPES, trx);
            user.useTransaction(trx);
            await user.delete();
        });
    }
}
