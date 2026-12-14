import { BaseSchema } from '@adonisjs/lucid/schema';

export default class extends BaseSchema {
    protected tableName = 'simulation_announcements';

    async up(): Promise<void> {
        this.schema.alterTable(this.tableName, (table) => {
            // Verdict du moteur sur la mise en œuvre de la mesure (voir app/types/measure_outcomes.ts), le mois où il a été rendu.
            table.string('outcome', 30).nullable();
            table.text('outcome_summary').nullable();
            table.string('outcome_month', 7).nullable();
            // Préparation évaluée par le moteur : elle borne la sévérité possible du verdict.
            table.string('preparation', 20).nullable();
            table.text('preparation_reason').nullable();
        });
    }

    async down(): Promise<void> {
        this.schema.alterTable(this.tableName, (table) => {
            table.dropColumn('outcome');
            table.dropColumn('outcome_summary');
            table.dropColumn('outcome_month');
            table.dropColumn('preparation');
            table.dropColumn('preparation_reason');
        });
    }
}
