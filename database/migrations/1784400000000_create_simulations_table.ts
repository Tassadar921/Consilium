import { BaseSchema } from '@adonisjs/lucid/schema';

export default class extends BaseSchema {
    protected tableName = 'simulations';

    async up(): Promise<void> {
        this.schema.createTable(this.tableName, (table) => {
            table.uuid('id').primary().defaultTo(this.raw('uuidv7()'));
            table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('cascade');
            table.string('name', 255).notNullable();
            table.string('status', 32).notNullable().defaultTo('active');
            table.string('start_month', 7).notNullable();
            table.string('current_month', 7).notNullable();
            table.text('context').nullable();
            table.timestamp('created_at').notNullable();
            table.timestamp('updated_at').nullable();
        });
    }

    async down(): Promise<void> {
        this.schema.dropTable(this.tableName);
    }
}
