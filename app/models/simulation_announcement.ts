import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm';
import { DateTime } from 'luxon';
import type { BelongsTo } from '@adonisjs/lucid/types/relations';
import Simulation from '#models/simulation';

export type ReactionIndicators = {
    popularity_delta: number;
    institutional_trust_delta: number;
    social_tension_delta: number;
    business_confidence_delta: number;
    consumer_confidence_delta: number;
    diplomatic_influence_delta: number;
    security_index_delta: number;
    sovereign_spread_delta: number;
};

export default class SimulationAnnouncement extends BaseModel {
    static table = 'simulation_announcements';

    @column({ isPrimary: true })
    declare id: string;

    @column()
    declare simulationId: string;

    @column()
    declare announcedAtMonth: string;

    @column()
    declare effectiveMonth: string | null;

    @column()
    declare text: string;

    @column()
    declare immediateReaction: string | null;

    @column({
        prepare: (v) => JSON.stringify(v),
        consume: (v) => (typeof v === 'string' ? JSON.parse(v) : v),
    })
    declare reactionIndicators: ReactionIndicators | null;

    @column()
    declare status: 'pending' | 'processed';

    @column({
        prepare: (v) => JSON.stringify(v),
        consume: (v) => (typeof v === 'string' ? JSON.parse(v) : v),
    })
    declare aiContext: Record<string, unknown> | null;

    @column.dateTime({ autoCreate: true })
    declare createdAt: DateTime;

    @column.dateTime({ autoCreate: true, autoUpdate: true })
    declare updatedAt: DateTime | null;

    @belongsTo(() => Simulation, { foreignKey: 'simulationId' })
    declare simulation: BelongsTo<typeof Simulation>;
}
