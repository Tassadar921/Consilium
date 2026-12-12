import { BaseSchema } from '@adonisjs/lucid/schema';

export default class extends BaseSchema {
    protected tableName = 'credit_gifts';

    async up(): Promise<void> {
        this.schema.createTable(this.tableName, (table) => {
            table.uuid('id').primary().defaultTo(this.raw('uuidv7()'));
            table.uuid('buyer_user_id').nullable().references('id').inTable('users').onDelete('set null');
            // Effacée dès que le cadeau est réclamé ou rendu (minimisation des données d'un tiers).
            table.string('recipient_email', 100).nullable();
            table.uuid('recipient_user_id').nullable().references('id').inTable('users').onDelete('set null');
            table.integer('amount').notNullable();
            table.string('message', 300).nullable();
            table.string('status', 20).notNullable();
            // Référence du paiement (session Stripe), renseignée par le webhook.
            table.string('payment_reference', 255).nullable();
            table.timestamp('expires_at').notNullable();
            table.timestamp('claimed_at').nullable();
            table.timestamp('returned_at').nullable();
            table.timestamp('created_at').notNullable();
            table.timestamp('updated_at').nullable();
            table.index(['status', 'expires_at']);
            table.index(['buyer_user_id', 'created_at']);
        });
        this.schema.raw("CREATE INDEX credit_gifts_pending_recipient_idx ON credit_gifts (LOWER(recipient_email)) WHERE status = 'pending'");
    }

    async down(): Promise<void> {
        this.schema.dropTable(this.tableName);
    }
}
