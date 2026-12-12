import { BaseSchema } from '@adonisjs/lucid/schema';

export default class extends BaseSchema {
    protected tableName = 'credit_purchases';

    async up(): Promise<void> {
        this.schema.createTable(this.tableName, (table) => {
            table.uuid('id').primary().defaultTo(this.raw('uuidv7()'));
            // Conservé sans utilisateur après suppression du compte : pièce comptable (10 ans, art. L123-22 du Code de commerce).
            table.uuid('user_id').nullable().references('id').inTable('users').onDelete('set null');
            table.string('status', 20).notNullable();
            table.string('lookup_key', 50).notNullable();
            table.integer('credits').notNullable();
            table.integer('amount_cents').notNullable();
            table.string('currency', 3).notNullable();
            table.string('stripe_checkout_session_id', 255).nullable().unique();
            table.string('stripe_payment_intent_id', 255).nullable().index();
            // Cadeau : destinataire saisi par l'acheteur (copié dans credit_gifts au paiement, puis effacé ici).
            table.string('gift_recipient_email', 100).nullable();
            table.string('gift_message', 300).nullable();
            table.uuid('credit_gift_id').nullable().references('id').inTable('credit_gifts').onDelete('set null');
            // Preuve de la renonciation au droit de rétractation (art. L221-28 13° du Code de la consommation).
            table.timestamp('withdrawal_waiver_at').notNullable();
            table.timestamp('terms_version_at').nullable();
            table.timestamp('paid_at').nullable();
            table.timestamp('reversed_at').nullable();
            table.timestamp('created_at').notNullable();
            table.timestamp('updated_at').nullable();
            table.index(['user_id', 'created_at']);
        });
    }

    async down(): Promise<void> {
        this.schema.dropTable(this.tableName);
    }
}
