import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm';
import { DateTime } from 'luxon';
import type { BelongsTo } from '@adonisjs/lucid/types/relations';
import Simulation from '#models/simulation';

export type SimulationIndicators = {
    gdp_growth: number;
    unemployment: number;
    inflation: number;
    purchasing_power: number;
    deficit_pct_gdp: number;
    debt_pct_gdp: number;
    sovereign_spread: number;
    trade_balance: number;
    business_confidence: number;
    consumer_confidence: number;
    popularity: number;
    institutional_trust: number;
    social_tension: number;
    security_index: number;
    diplomatic_influence: number;
    energy_independence: number;
    inequality_index: number;
    healthcare_quality: number;
    education_index: number;
    housing_affordability: number;
};

export type PendingEvent = {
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
        prepare: (v) => (v ? JSON.stringify(v) : null),
        consume: (v) => (typeof v === 'string' ? JSON.parse(v) : v),
    })
    declare pendingEvent: PendingEvent | null;

    @column.dateTime({ autoCreate: true })
    declare createdAt: DateTime;

    @column.dateTime({ autoCreate: true, autoUpdate: true })
    declare updatedAt: DateTime | null;

    @belongsTo(() => Simulation, { foreignKey: 'simulationId' })
    declare simulation: BelongsTo<typeof Simulation>;
}
