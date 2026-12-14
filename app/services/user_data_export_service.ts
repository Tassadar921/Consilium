import type User from '#models/user';
import SimulationRepository from '#repositories/simulation_repository';
import SimulationTurnRepository from '#repositories/simulation_turn_repository';
import SimulationAnnouncementRepository from '#repositories/simulation_announcement_repository';
import CreditTransactionRepository from '#repositories/credit_transaction_repository';
import AiUsageLogRepository from '#repositories/ai_usage_log_repository';
import CreditGiftRepository from '#repositories/credit_gift_repository';
import CreditPurchaseRepository from '#repositories/credit_purchase_repository';

/** Export RGPD (droits d'accès et de portabilité) : toutes les données rattachées au compte, dans un format lisible par machine. */
export default class UserDataExportService {
    constructor(
        private readonly simulationRepository: SimulationRepository = new SimulationRepository(),
        private readonly turnRepository: SimulationTurnRepository = new SimulationTurnRepository(),
        private readonly announcementRepository: SimulationAnnouncementRepository = new SimulationAnnouncementRepository(),
        private readonly transactionRepository: CreditTransactionRepository = new CreditTransactionRepository(),
        private readonly usageLogRepository: AiUsageLogRepository = new AiUsageLogRepository(),
        private readonly giftRepository: CreditGiftRepository = new CreditGiftRepository(),
        private readonly purchaseRepository: CreditPurchaseRepository = new CreditPurchaseRepository()
    ) {}

    async build(user: User): Promise<Record<string, unknown>> {
        const [simulations, transactions, usageLogs, giftsSent, purchases] = await Promise.all([
            this.simulationRepository.findByUser(user.id),
            this.transactionRepository.findByUser(user.id),
            this.usageLogRepository.findByUser(user.id),
            this.giftRepository.findByBuyer(user.id),
            this.purchaseRepository.findCompletedByUser(user.id),
        ]);

        const exportedSimulations = await Promise.all(
            simulations.map(async (simulation) => {
                const [turns, announcements] = await Promise.all([this.turnRepository.findBySimulation(simulation.id), this.announcementRepository.findBySimulation(simulation.id)]);
                return {
                    id: simulation.id,
                    name: simulation.name,
                    status: simulation.status,
                    start_month: simulation.startMonth,
                    current_month: simulation.currentMonth,
                    context: simulation.context,
                    created_at: simulation.createdAt.toISO(),
                    turns: turns.map((turn) => ({
                        month: turn.month,
                        indicators: turn.indicators,
                        regimes: turn.regimes,
                        narrative: turn.narrative,
                        events: turn.events,
                        pending_events: turn.pendingEvents,
                    })),
                    announcements: announcements.map((a) => ({
                        announced_at_month: a.announcedAtMonth,
                        effective_month: a.effectiveMonth,
                        text: a.text,
                        status: a.status,
                        outcome: a.outcome,
                        outcome_summary: a.outcomeSummary,
                        outcome_month: a.outcomeMonth,
                        preparation: a.preparation,
                        preparation_reason: a.preparationReason,
                        created_at: a.createdAt.toISO(),
                    })),
                };
            })
        );

        return {
            export_date: new Date().toISOString(),
            account: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                created_at: user.createdAt.toISO(),
                updated_at: user.updatedAt?.toISO() ?? null,
                last_login_at: user.lastLoginAt?.toISO() ?? null,
                accepted_terms_at: user.acceptedTermsAt?.toISO() ?? null,
            },
            credits: {
                balance: user.creditBalance,
                transactions: transactions.map((t) => ({
                    date: t.createdAt.toISO(),
                    type: t.type,
                    amount: t.amount,
                    balance_after: t.balanceAfter,
                    description: t.description,
                })),
            },
            purchases: purchases.map((purchase) => ({
                date: purchase.paidAt?.toISO() ?? purchase.createdAt.toISO(),
                status: purchase.status,
                credits: purchase.credits,
                amount: purchase.amountCents / 100,
                currency: purchase.currency,
                is_gift: Boolean(purchase.creditGiftId),
                withdrawal_waiver_at: purchase.withdrawalWaiverAt.toISO(),
                reversed_at: purchase.reversedAt?.toISO() ?? null,
            })),
            gifts_sent: giftsSent.map((gift) => ({
                date: gift.createdAt.toISO(),
                amount: gift.amount,
                recipient_email: gift.recipientEmail,
                message: gift.message,
                status: gift.status,
                expires_at: gift.expiresAt.toISO(),
                claimed_at: gift.claimedAt?.toISO() ?? null,
                returned_at: gift.returnedAt?.toISO() ?? null,
            })),
            ai_usage: usageLogs.map((log) => ({
                date: log.createdAt.toISO(),
                action: log.action,
                simulation_id: log.simulationId,
                model: log.model,
                input_tokens: log.inputTokens,
                output_tokens: log.outputTokens,
                cache_creation_input_tokens: log.cacheCreationInputTokens,
                cache_read_input_tokens: log.cacheReadInputTokens,
                credits_charged: log.creditsCharged,
                succeeded: log.succeeded,
            })),
            simulations: exportedSimulations,
        };
    }

    filename(user: User): string {
        return `export-${user.username}-${new Date().toISOString().slice(0, 10)}.json`;
    }
}
