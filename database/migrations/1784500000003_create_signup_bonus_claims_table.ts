import { BaseSchema } from '@adonisjs/lucid/schema';

/**
 * Bonus d'inscription attribués. Ne contient que des empreintes HMAC (jamais l'email ou l'IP en clair)
 * et survit à la suppression du compte, pour empêcher de toucher le bonus plusieurs fois.
 */
export default class extends BaseSchema {
    protected tableName = 'signup_bonus_claims';

    async up(): Promise<void> {
        this.schema.createTable(this.tableName, (table) => {
            table.uuid('id').primary().defaultTo(this.raw('uuidv7()'));
            table.uuid('user_id').nullable().references('id').inTable('users').onDelete('set null');
            table.string('email_hash', 64).notNullable().unique();
            // Effacée après la fenêtre de limitation par IP (voir config/credits.ts).
            table.string('ip_hash', 64).nullable();
            table.timestamp('created_at').notNullable();
            table.index(['ip_hash', 'created_at']);
        });
    }

    async down(): Promise<void> {
        this.schema.dropTable(this.tableName);
    }
}
