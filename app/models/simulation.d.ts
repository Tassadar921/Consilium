import { BaseModel } from '@adonisjs/lucid/orm';
import { DateTime } from 'luxon';
import type { HasMany } from '@adonisjs/lucid/types/relations';
import SimulationTurn from '#models/simulation_turn';
import SimulationAnnouncement from '#models/simulation_announcement';
export default class Simulation extends BaseModel {
    static table: string;
    id: string;
    userId: string;
    name: string;
    status: 'active' | 'ended' | 'lost';
    startMonth: string;
    currentMonth: string;
    context: string | null;
    createdAt: DateTime;
    updatedAt: DateTime | null;
    turns: HasMany<typeof SimulationTurn>;
    announcements: HasMany<typeof SimulationAnnouncement>;
}
