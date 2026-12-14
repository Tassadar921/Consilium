import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm';
import { DateTime } from 'luxon';
import type { BelongsTo } from '@adonisjs/lucid/types/relations';
import Simulation from '#models/simulation';

import type { SimulationIndicators } from '#types/simulation_indicators';
import type { RegimeKey } from '#types/simulation_regimes';
export type { SimulationIndicators };

export type PendingEvent = {
    id: string;
    title: string;
    description: string;
    type: 'economic' | 'political' | 'social' | 'international' | 'environmental';
    advisorBrief: string;
};

export type SimulationEvent = {
    title: string;
    description: string;
    type: 'economic' | 'political' | 'social' | 'international' | 'environmental';
};

export default class SimulationTurn extends BaseModel {
    static table = 'simulation_turns';

    @column({ isPrimary: true })
    declare id: string;

    @column()
    declare simulationId: string;

    @column()
    declare month: string;

    @column({
        prepare: (v) => JSON.stringify(v),
        consume: (v) => (typeof v === 'string' ? JSON.parse(v) : v),
    })
    declare indicators: SimulationIndicators;

    /** 1 à 3 régimes combinés, le dominant en premier. */
    @column()
    declare regimes: RegimeKey[];

    @column()
    declare narrative: string;

    @column({
        prepare: (v) => JSON.stringify(v),
        consume: (v) => (typeof v === 'string' ? JSON.parse(v) : v),
    })
    declare events: SimulationEvent[];

    @column({
        prepare: (v) => JSON.stringify(v),
        consume: (v) => (typeof v === 'string' ? JSON.parse(v) : v),
    })
    declare aiContext: Record<string, unknown> | null;

    @column({
        prepare: (v) => JSON.stringify(v),
        consume: (v) => (typeof v === 'string' ? JSON.parse(v) : v),
    })
    declare pendingEvents: PendingEvent[];

    @column.dateTime({ autoCreate: true })
    declare createdAt: DateTime;

    @column.dateTime({ autoCreate: true, autoUpdate: true })
    declare updatedAt: DateTime | null;

    @belongsTo(() => Simulation, { foreignKey: 'simulationId' })
    declare simulation: BelongsTo<typeof Simulation>;
}
