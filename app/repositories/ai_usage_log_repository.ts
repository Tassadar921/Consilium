import BaseRepository from '#repositories/base/base_repository';
import AiUsageLog from '#models/ai_usage_log';
import type AiActionEnum from '#types/enum/ai_action_enum';

export default class AiUsageLogRepository extends BaseRepository<typeof AiUsageLog> {
    constructor() {
        super(AiUsageLog);
    }

    /**
     * Estimation du prix d'une action : moyenne des derniers débits de cette partie (le coût monte avec l'historique),
     * à défaut moyenne récente tous joueurs confondus, à défaut null.
     */
    async estimateCredits(action: AiActionEnum, simulationId: string): Promise<number | null> {
        return (await this.averageRecentCredits(action, simulationId, 3)) ?? (await this.averageRecentCredits(action, null, 50));
    }

    private async averageRecentCredits(action: AiActionEnum, simulationId: string | null, limit: number): Promise<number | null> {
        const query = AiUsageLog.query().where('action', action).where('succeeded', true);
        if (simulationId) query.where('simulation_id', simulationId);
        const rows = await query.orderBy('created_at', 'desc').limit(limit);
        if (!rows.length) return null;
        return Math.round(rows.reduce((sum, row) => sum + row.creditsCharged, 0) / rows.length);
    }

    async findByUser(userId: string): Promise<AiUsageLog[]> {
        return AiUsageLog.query().where('user_id', userId).orderBy('created_at', 'desc');
    }
}
