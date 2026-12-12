import { DateTime } from 'luxon';
import type { TransactionClientContract } from '@adonisjs/lucid/types/database';
import BaseRepository from '#repositories/base/base_repository';
import SignupBonusClaim from '#models/signup_bonus_claim';
import creditsConfig from '#config/credits';

export default class SignupBonusClaimRepository extends BaseRepository<typeof SignupBonusClaim> {
    constructor() {
        super(SignupBonusClaim);
    }

    async existsForEmailHash(emailHash: string, trx?: TransactionClientContract): Promise<boolean> {
        const query = trx ? SignupBonusClaim.query({ client: trx }) : SignupBonusClaim.query();
        return (await query.where('email_hash', emailHash).first()) !== null;
    }

    async countRecentForIp(ipHash: string, trx?: TransactionClientContract): Promise<number> {
        const since = DateTime.now().minus({ days: creditsConfig.signupBonusIpWindowDays });
        const query = trx ? SignupBonusClaim.query({ client: trx }) : SignupBonusClaim.query();
        const rows = await query.where('ip_hash', ipHash).where('created_at', '>=', since.toSQL()!).count('* as total');
        return Number(rows[0].$extras.total);
    }

    /** Minimisation des données : l'empreinte IP n'est utile que pendant la fenêtre de limitation, l'empreinte email que pendant sa durée de conservation. */
    async purgeExpired(): Promise<{ ipHashesCleared: number; claimsDeleted: number }> {
        const ipCutoff = DateTime.now().minus({ days: creditsConfig.signupBonusIpWindowDays }).toSQL()!;
        const claimCutoff = DateTime.now().minus({ years: creditsConfig.signupBonusEmailRetentionYears }).toSQL()!;

        const cleared = await SignupBonusClaim.query().whereNotNull('ip_hash').where('created_at', '<', ipCutoff).update({ ip_hash: null });
        const deleted = await SignupBonusClaim.query().where('created_at', '<', claimCutoff).delete();

        return { ipHashesCleared: Number(cleared[0] ?? 0), claimsDeleted: Number(deleted[0] ?? 0) };
    }
}
