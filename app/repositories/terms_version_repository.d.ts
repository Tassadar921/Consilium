import BaseRepository from '#repositories/base/base_repository';
import TermsVersion from '#models/terms_version';
import type { TermsVersionRaw } from '#helpers/terms_helper';
export declare const TERMS_CACHE_KEY = "terms:latest_version";
export declare const TERMS_CACHE_TAG = "terms";
export default class TermsVersionRepository extends BaseRepository<typeof TermsVersion> {
    constructor();
    getLatest(): Promise<TermsVersionRaw | null>;
    invalidate(data: {
        gracePeriodDays: number;
        note?: string | null;
    }): Promise<void>;
}
