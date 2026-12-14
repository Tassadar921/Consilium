import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm';
import { DateTime } from 'luxon';
import type { BelongsTo } from '@adonisjs/lucid/types/relations';
import Simulation from '#models/simulation';
import type { MeasureOutcome, PreparationLevel } from '#types/measure_outcomes';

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

    /** Verdict du moteur sur sa mise en œuvre ; null tant qu'elle n'a pas été examinée (ou pour les mesures d'avant ce mécanisme). */
    @column()
    declare outcome: MeasureOutcome | null;

    @column()
    declare outcomeSummary: string | null;

    @column()
    declare outcomeMonth: string | null;

    /** Préparation évaluée par le moteur au moment du verdict. */
    @column()
    declare preparation: PreparationLevel | null;

    @column()
    declare preparationReason: string | null;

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
