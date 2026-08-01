import { BaseModel } from '@adonisjs/lucid/orm';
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
    static table: string;
    id: string;
    simulationId: string;
    month: string;
    indicators: SimulationIndicators;
    narrative: string;
    events: SimulationEvent[];
    aiContext: Record<string, unknown> | null;
    pendingEvent: PendingEvent | null;
    createdAt: DateTime;
    updatedAt: DateTime | null;
    simulation: BelongsTo<typeof Simulation>;
}
