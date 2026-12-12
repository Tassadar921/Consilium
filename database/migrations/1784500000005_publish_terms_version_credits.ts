import { BaseSchema } from '@adonisjs/lucid/schema';
import cache from '@adonisjs/cache/services/main';
import { TERMS_CACHE_TAG } from '#repositories/terms_version_repository';

/** Nouvelle version des CGU (crédits, paiement, usage loyal) : chaque membre devra l'accepter sous 30 jours. */
const NOTE = 'CGU décembre 2026 : crédits, achat et rétractation, usage loyal, sous-traitants';

export default class extends BaseSchema {
    async up(): Promise<void> {
        this.defer(async (db) => {
            await db.table('terms_versions').insert({ invalidated_at: new Date(), grace_period_days: 30, note: NOTE, created_at: new Date() });
            // La dernière version est mise en cache 24 h par l'InertiaMiddleware.
            await cache.deleteByTag({ tags: [TERMS_CACHE_TAG] });
        });
    }

    async down(): Promise<void> {
        this.defer(async (db) => {
            await db.from('terms_versions').where('note', NOTE).delete();
            await cache.deleteByTag({ tags: [TERMS_CACHE_TAG] });
        });
    }
}
