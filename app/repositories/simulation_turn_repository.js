import BaseRepository from '#repositories/base/base_repository';
import SimulationTurn from '#models/simulation_turn';
export default class SimulationTurnRepository extends BaseRepository {
    constructor() {
        super(SimulationTurn);
    }
    async findBySimulation(simulationId) {
        return SimulationTurn.query().where('simulation_id', simulationId).orderBy('month', 'asc');
    }
    async findForMonth(simulationId, month) {
        return SimulationTurn.query().where('simulation_id', simulationId).where('month', month).first();
    }
    async clearPendingEvent(turnId, response, existingAiContext) {
        await SimulationTurn.query()
            .where('id', turnId)
            .update({
            pending_event: null,
            ai_context: JSON.stringify({ ...(existingAiContext ?? {}), pendingEventOutcome: { response } }),
        });
    }
}
