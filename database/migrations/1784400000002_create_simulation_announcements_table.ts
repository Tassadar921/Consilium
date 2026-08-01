import { BaseSchema } from '@adonisjs/lucid/schema';

export default class extends BaseSchema {
    protected tableName = 'simulation_announcements';

    async up(): Promise<void> {
        this.schema.createTable(this.tableName, (table) => {
            table.uuid('id').primary().defaultTo(this.raw('uuidv7()'));
            table.uuid('simulation_id').notNullable().references('id').inTable('simulations').onDelete('cascade');
            table.string('announced_at_month', 7).notNullable();
            table.text('text').notNullable();
            table.text('immediate_reaction').nullable();
            table.jsonb('reaction_indicators').nullable();
            table.string('status', 32).notNullable().defaultTo('pending');
            table.jsonb('ai_context').nullable();
            table.timestamp('created_at').notNullable();
            table.timestamp('updated_at').nullable();
        });
    }

    async down(): Promise<void> {
        this.schema.dropTable(this.tableName);
    }
}
