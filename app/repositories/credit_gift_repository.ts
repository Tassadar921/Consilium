import { DateTime } from 'luxon';
import type { TransactionClientContract } from '@adonisjs/lucid/types/database';
import BaseRepository from '#repositories/base/base_repository';
import CreditGift from '#models/credit_gift';
import CreditGiftStatusEnum from '#types/enum/credit_gift_status_enum';

export default class CreditGiftRepository extends BaseRepository<typeof CreditGift> {
    constructor() {
        super(CreditGift);
    }

    async countByBuyerSince(buyerUserId: string, since: DateTime): Promise<number> {
        const rows = await CreditGift.query().where('buyer_user_id', buyerUserId).where('created_at', '>=', since.toSQL()!).count('* as total');
        return Number(rows[0].$extras.total);
    }

    /** Cadeaux en attente adressés à cette adresse (casse ignorée), verrouillés pour la transaction en cours. */
    async findPendingForEmail(email: string, trx: TransactionClientContract): Promise<CreditGift[]> {
        return CreditGift.query({ client: trx })
            .where('status', CreditGiftStatusEnum.PENDING)
            .whereRaw('LOWER(recipient_email) = ?', [email.trim().toLowerCase()])
            .where('expires_at', '>', DateTime.now().toSQL()!)
            .forUpdate();
    }

    async findExpiredPending(): Promise<CreditGift[]> {
        return CreditGift.query().where('status', CreditGiftStatusEnum.PENDING).where('expires_at', '<=', DateTime.now().toSQL()!);
    }

    async lockById(id: string, trx: TransactionClientContract): Promise<CreditGift | null> {
        return CreditGift.query({ client: trx }).where('id', id).forUpdate().first();
    }

    async findByBuyer(buyerUserId: string): Promise<CreditGift[]> {
        return CreditGift.query().where('buyer_user_id', buyerUserId).orderBy('created_at', 'desc');
    }
}
