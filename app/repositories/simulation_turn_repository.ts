import BaseRepository from '#repositories/base/base_repository';
import SimulationTurn from '#models/simulation_turn';

export default class SimulationTurnRepository extends BaseRepository<typeof SimulationTurn> {
    constructor() {
        super(SimulationTurn);
    }

    async findBySimulation(simulationId: string): Promise<SimulationTurn[]> {
        return SimulationTurn.query().where('simulation_id', simulationId).orderBy('month', 'asc');
    }

    async findForMonth(simulationId: string, month: string): Promise<SimulationTurn | null> {
        return SimulationTurn.query().where('simulation_id', simulationId).where('month', month).first();
    }

    async clearPendingEvent(turnId: string, response: string | null, existingAiContext: Record<string, unknown> | null): Promise<void> {
        await SimulationTurn.query()
            .where('id', turnId)
            .update({
                pending_event: null,
                ai_context: JSON.stringify({ ...(existingAiContext ?? {}), pendingEventOutcome: { response } }),
            });
    }
}
