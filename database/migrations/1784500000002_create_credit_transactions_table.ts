import { BaseSchema } from '@adonisjs/lucid/schema';

export default class extends BaseSchema {
    protected tableName = 'credit_transactions';

    async up(): Promise<void> {
        this.schema.createTable(this.tableName, (table) => {
            table.uuid('id').primary().defaultTo(this.raw('uuidv7()'));
            // Nullable : à la suppression du compte, les traces de paiement sont conservées anonymisées (obligation comptable),
            // les autres mouvements sont effacés explicitement par AccountDeletionService.
            table.uuid('user_id').nullable().references('id').inTable('users').onDelete('set null');
            table.string('type', 30).notNullable();
            // Signé : positif pour un crédit, négatif pour une consommation.
            table.integer('amount').notNullable();
            table.integer('balance_after').notNullable();
            table.uuid('ai_usage_log_id').nullable().references('id').inTable('ai_usage_logs').onDelete('set null');
            table.string('description').nullable();
            table.jsonb('metadata').nullable();
            table.timestamp('created_at').notNullable();
            table.index(['user_id', 'created_at']);
            table.index(['user_id', 'type']);
        });
    }

    async down(): Promise<void> {
        this.schema.dropTable(this.tableName);
    }
}
