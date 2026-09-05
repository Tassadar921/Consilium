import { randomUUID } from 'node:crypto';
import { BaseSchema } from '@adonisjs/lucid/schema';

export default class extends BaseSchema {
    async up(): Promise<void> {
        this.schema.alterTable('simulation_turns', (table) => {
            table.jsonb('pending_events').notNullable().defaultTo('[]');
        });

        this.defer(async (db) => {
            const rows = await db.from('simulation_turns').select('id', 'pending_event').whereNotNull('pending_event');
            for (const row of rows) {
                const single = typeof row.pending_event === 'string' ? JSON.parse(row.pending_event) : row.pending_event;
                await db
                    .from('simulation_turns')
                    .where('id', row.id)
                    .update({ pending_events: JSON.stringify([{ id: randomUUID(), ...single }]) });
            }
        });

        this.schema.alterTable('simulation_turns', (table) => {
            table.dropColumn('pending_event');
        });

        this.schema.alterTable('simulation_announcements', (table) => {
            table.string('effective_month', 7).nullable();
        });
    }

    async down(): Promise<void> {
        this.schema.alterTable('simulation_turns', (table) => {
            table.jsonb('pending_event').nullable().defaultTo(null);
        });

        this.schema.alterTable('simulation_turns', (table) => {
            table.dropColumn('pending_events');
        });

        this.schema.alterTable('simulation_announcements', (table) => {
            table.dropColumn('effective_month');
        });
    }
}
