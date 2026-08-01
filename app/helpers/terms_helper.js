import { DateTime } from 'luxon';
import UserRoleEnum from '#types/enum/user_role_enum';
export function deserializeTermsVersion(raw) {
    if (!raw)
        return null;
    return { invalidatedAt: DateTime.fromISO(raw.invalidatedAt), gracePeriodDays: raw.gracePeriodDays };
}
export function isTermsOutdated(user, latest) {
    if (user.role === UserRoleEnum.ADMIN)
        return false;
    if (!latest)
        return false;
    if (!user.acceptedTermsAt)
        return true;
    return user.acceptedTermsAt.toMillis() < latest.invalidatedAt.toMillis();
}
export function isAccountDeactivated(user, latest) {
    if (!isTermsOutdated(user, latest))
        return false;
    const deadline = latest.invalidatedAt.plus({ days: latest.gracePeriodDays });
    return DateTime.now().toMillis() >= deadline.toMillis();
}
