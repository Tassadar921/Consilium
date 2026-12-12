import { createHmac } from 'node:crypto';
import env from '#start/env';

const GMAIL_DOMAINS = new Set(['gmail.com', 'googlemail.com']);

/**
 * Forme canonique d'une adresse, pour reconnaître les alias d'une même boîte :
 * casse ignorée, sous-adresse « +étiquette » retirée, et chez Gmail les points du nom ignorés.
 */
export function canonicalEmail(email: string): string {
    const normalized = email.trim().toLowerCase();
    const at = normalized.lastIndexOf('@');
    if (at <= 0) return normalized;

    let local = normalized.slice(0, at).split('+')[0];
    let domain = normalized.slice(at + 1);

    if (GMAIL_DOMAINS.has(domain)) {
        domain = 'gmail.com';
        local = local.replaceAll('.', '');
    }

    return `${local}@${domain}`;
}

/** Empreinte non réversible sans la clé de l'application (HMAC-SHA256 avec APP_KEY). */
export function hashIdentifier(value: string): string {
    return createHmac('sha256', env.get('APP_KEY').release()).update(value).digest('hex');
}
