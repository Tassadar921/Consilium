import { BaseModel, column } from '@adonisjs/lucid/orm';
import { DateTime } from 'luxon';
import type AiActionEnum from '#types/enum/ai_action_enum';

export default class AiUsageLog extends BaseModel {
    static table = 'ai_usage_logs';

    @column({ isPrimary: true })
    declare id: string;

    @column()
    declare userId: string | null;

    @column()
    declare simulationId: string | null;

    @column()
    declare action: AiActionEnum;

    @column()
    declare model: string;

    @column()
    declare inputTokens: number;

    @column()
    declare outputTokens: number;

    @column()
    declare cacheCreationInputTokens: number;

    @column()
    declare cacheReadInputTokens: number;

    @column()
    declare costMicroUsd: number;

    /** Taux appliqué à cet appel, pour recalculer exactement le coût en euros. */
    @column()
    declare usdToEur: number;

    @column()
    declare creditsCharged: number;

    @column()
    declare succeeded: boolean;

    @column.dateTime({ autoCreate: true })
    declare createdAt: DateTime;
}
