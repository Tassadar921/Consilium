import type User from '#models/user';
import { DateTime } from 'luxon';
export interface TermsVersionRaw {
    invalidatedAt: string;
    gracePeriodDays: number;
}
export interface LatestTermsVersion {
    invalidatedAt: DateTime;
    gracePeriodDays: number;
}
export declare function deserializeTermsVersion(raw: TermsVersionRaw | null): LatestTermsVersion | null;
export declare function isTermsOutdated(user: User, latest: LatestTermsVersion | null): boolean;
export declare function isAccountDeactivated(user: User, latest: LatestTermsVersion | null): boolean;
