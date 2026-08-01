import { BaseModel, column, hasMany } from '@adonisjs/lucid/orm';
import { DateTime } from 'luxon';
import type { HasMany } from '@adonisjs/lucid/types/relations';
import SimulationTurn from '#models/simulation_turn';
import SimulationAnnouncement from '#models/simulation_announcement';

export default class Simulation extends BaseModel {
    static table = 'simulations';

    @column({ isPrimary: true })
    declare id: string;

    @column()
    declare userId: string;

    @column()
    declare name: string;

    @column()
    declare status: 'active' | 'ended' | 'lost';

    @column()
    declare startMonth: string;

    @column()
    declare currentMonth: string;

    @column()
    declare context: string | null;

    @column.dateTime({ autoCreate: true })
    declare createdAt: DateTime;

    @column.dateTime({ autoCreate: true, autoUpdate: true })
    declare updatedAt: DateTime | null;

    @hasMany(() => SimulationTurn, { foreignKey: 'simulationId' })
    declare turns: HasMany<typeof SimulationTurn>;

    @hasMany(() => SimulationAnnouncement, { foreignKey: 'simulationId' })
    declare announcements: HasMany<typeof SimulationAnnouncement>;
}
