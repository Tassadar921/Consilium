import { BaseSchema } from '@adonisjs/lucid/schema';

export default class extends BaseSchema {
    protected tableName = 'simulation_turns';

    async up(): Promise<void> {
        this.schema.alterTable(this.tableName, (table) => {
            table.jsonb('pending_event').nullable().defaultTo(null);
        });
    }

    async down(): Promise<void> {
        this.schema.alterTable(this.tableName, (table) => {
            table.dropColumn('pending_event');
        });
    }
}
