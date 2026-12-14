import { BaseSchema } from '@adonisjs/lucid/schema';

export default class extends BaseSchema {
    protected tableName = 'simulation_turns';

    async up(): Promise<void> {
        this.schema.alterTable(this.tableName, (table) => {
            // Régime en vigueur à la fin du mois : 1 à 3 régimes combinés, le premier dominant. Les tours existants étaient en démocratie représentative.
            table.specificType('regimes', 'text[]').notNullable().defaultTo(this.raw("'{representative_democracy}'"));
        });
    }

    async down(): Promise<void> {
        this.schema.alterTable(this.tableName, (table) => {
            table.dropColumn('regimes');
        });
    }
}
