import { BaseSchema } from '@adonisjs/lucid/schema';

export default class extends BaseSchema {
    protected tableName = 'simulation_turns';

    async up(): Promise<void> {
        this.schema.createTable(this.tableName, (table) => {
            table.uuid('id').primary().defaultTo(this.raw('uuidv7()'));
            table.uuid('simulation_id').notNullable().references('id').inTable('simulations').onDelete('cascade');
            table.string('month', 7).notNullable();
            table.jsonb('indicators').notNullable();
            table.text('narrative').notNullable();
            table.jsonb('events').notNullable().defaultTo('[]');
            table.jsonb('ai_context').nullable();
            table.unique(['simulation_id', 'month']);
            table.timestamp('created_at').notNullable();
            table.timestamp('updated_at').nullable();
        });
    }

    async down(): Promise<void> {
        this.schema.dropTable(this.tableName);
    }
}
