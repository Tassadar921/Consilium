import { BaseModel } from '@adonisjs/lucid/orm';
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
    static table: string;
    id: string;
    simulationId: string;
    announcedAtMonth: string;
    text: string;
    immediateReaction: string | null;
    reactionIndicators: ReactionIndicators | null;
    status: 'pending' | 'processed';
    aiContext: Record<string, unknown> | null;
    createdAt: DateTime;
    updatedAt: DateTime | null;
    simulation: BelongsTo<typeof Simulation>;
}
