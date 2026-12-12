import { BaseSchema } from '@adonisjs/lucid/schema';

export default class extends BaseSchema {
    protected tableName = 'ai_usage_logs';

    async up(): Promise<void> {
        this.schema.createTable(this.tableName, (table) => {
            table.uuid('id').primary().defaultTo(this.raw('uuidv7()'));
            // Conservé après suppression du compte ou de la simulation, pour le suivi des marges.
            table.uuid('user_id').nullable().references('id').inTable('users').onDelete('set null');
            table.uuid('simulation_id').nullable().references('id').inTable('simulations').onDelete('set null');
            table.string('action', 30).notNullable();
            table.string('model', 100).notNullable();
            table.integer('input_tokens').notNullable().defaultTo(0);
            table.integer('output_tokens').notNullable().defaultTo(0);
            table.integer('cache_creation_input_tokens').notNullable().defaultTo(0);
            table.integer('cache_read_input_tokens').notNullable().defaultTo(0);
            table.integer('cost_micro_usd').notNullable();
            table.double('usd_to_eur').notNullable();
            table.integer('credits_charged').notNullable().defaultTo(0);
            table.boolean('succeeded').notNullable();
            table.timestamp('created_at').notNullable();
            table.index(['user_id', 'created_at']);
            table.index(['created_at']);
        });
    }

    async down(): Promise<void> {
        this.schema.dropTable(this.tableName);
    }
}
