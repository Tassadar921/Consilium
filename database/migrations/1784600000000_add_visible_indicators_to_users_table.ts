import { BaseSchema } from '@adonisjs/lucid/schema';

export default class extends BaseSchema {
    protected tableName = 'users';

    async up(): Promise<void> {
        this.schema.alterTable(this.tableName, (table) => {
            // Indicateurs affichés en haut de la simulation ; NULL = sélection par défaut.
            table.specificType('visible_indicators', 'text[]').nullable();
        });
    }

    async down(): Promise<void> {
        this.schema.alterTable(this.tableName, (table) => {
            table.dropColumn('visible_indicators');
        });
    }
}
