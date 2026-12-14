import { BaseSchema } from '@adonisjs/lucid/schema';

export default class extends BaseSchema {
    protected tableName = 'simulation_turns';

    async up(): Promise<void> {
        this.schema.alterTable(this.tableName, (table) => {
            // Régime en vigueur à la fin du mois ; les tours existants étaient tous en démocratie représentative.
            table.string('regime', 50).notNullable().defaultTo('representative_democracy');
        });
    }

    async down(): Promise<void> {
        this.schema.alterTable(this.tableName, (table) => {
            table.dropColumn('regime');
        });
    }
}
