import BaseRepository from '#repositories/base/base_repository';
import TermsVersion from '#models/terms_version';
import { DateTime } from 'luxon';
export const TERMS_CACHE_KEY = 'terms:latest_version';
export const TERMS_CACHE_TAG = 'terms';
export default class TermsVersionRepository extends BaseRepository {
    constructor() {
        super(TermsVersion);
    }
    async getLatest() {
        const v = await TermsVersion.query().orderBy('invalidated_at', 'desc').first();
        if (!v)
            return null;
        return { invalidatedAt: v.invalidatedAt.toISO(), gracePeriodDays: v.gracePeriodDays };
    }
    async invalidate(data) {
        await TermsVersion.create({
            invalidatedAt: DateTime.now(),
            gracePeriodDays: data.gracePeriodDays,
            note: data.note ?? null,
        });
    }
}
