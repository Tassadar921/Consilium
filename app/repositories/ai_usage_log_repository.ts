import BaseRepository from '#repositories/base/base_repository';
import db from '@adonisjs/lucid/services/db';
import type { DateTime } from 'luxon';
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

    /** Synthèse de consommation d'un joueur : nombre d'appels, crédits débités, coût réel en euros. */
    async summaryForUser(userId: string): Promise<{ calls: number; credits: number; costEur: number }> {
        const result = await db.rawQuery(
            'SELECT COUNT(*)::int AS calls, COALESCE(SUM(credits_charged), 0)::int AS credits, COALESCE(SUM(cost_micro_usd * usd_to_eur), 0) / 1e6 AS cost_eur FROM ai_usage_logs WHERE user_id = ?',
            [userId]
        );
        const row = result.rows[0];
        return { calls: row.calls, credits: row.credits, costEur: Number(row.cost_eur) };
    }

    /** Marge par action depuis une date : coût réel Anthropic (€) face à la valeur des crédits débités. */
    async marginByAction(since: DateTime): Promise<{ action: string; calls: number; failedCalls: number; credits: number; costEur: number; failedCostEur: number }[]> {
        const result = await db.rawQuery(
            `SELECT action,
                    COUNT(*) FILTER (WHERE succeeded)::int AS calls,
                    COUNT(*) FILTER (WHERE NOT succeeded)::int AS failed_calls,
                    COALESCE(SUM(credits_charged), 0)::int AS credits,
                    COALESCE(SUM(cost_micro_usd * usd_to_eur) FILTER (WHERE succeeded), 0) / 1e6 AS cost_eur,
                    COALESCE(SUM(cost_micro_usd * usd_to_eur) FILTER (WHERE NOT succeeded), 0) / 1e6 AS failed_cost_eur
             FROM ai_usage_logs WHERE created_at >= ? GROUP BY action ORDER BY action`,
            [since.toSQL()]
        );
        return result.rows.map((row: Record<string, unknown>) => ({
            action: String(row.action),
            calls: Number(row.calls),
            failedCalls: Number(row.failed_calls),
            credits: Number(row.credits),
            costEur: Number(row.cost_eur),
            failedCostEur: Number(row.failed_cost_eur),
        }));
    }

    /** Parties les plus coûteuses depuis une date (coût réel en euros). */
    async topSimulationsByCost(
        since: DateTime,
        limit: number = 10
    ): Promise<{ simulationId: string; name: string | null; username: string | null; calls: number; credits: number; costEur: number }[]> {
        const result = await db.rawQuery(
            `SELECT l.simulation_id, s.name, u.username, COUNT(*)::int AS calls, COALESCE(SUM(l.credits_charged), 0)::int AS credits, SUM(l.cost_micro_usd * l.usd_to_eur) / 1e6 AS cost_eur
             FROM ai_usage_logs l
             LEFT JOIN simulations s ON s.id = l.simulation_id
             LEFT JOIN users u ON u.id = l.user_id
             WHERE l.created_at >= ? AND l.simulation_id IS NOT NULL
             GROUP BY l.simulation_id, s.name, u.username
             ORDER BY cost_eur DESC LIMIT ?`,
            [since.toSQL(), limit]
        );
        return result.rows.map((row: Record<string, unknown>) => ({
            simulationId: String(row.simulation_id),
            name: (row.name as string | null) ?? null,
            username: (row.username as string | null) ?? null,
            calls: Number(row.calls),
            credits: Number(row.credits),
            costEur: Number(row.cost_eur),
        }));
    }

    async findByUser(userId: string): Promise<AiUsageLog[]> {
        return AiUsageLog.query().where('user_id', userId).orderBy('created_at', 'desc');
    }
}
