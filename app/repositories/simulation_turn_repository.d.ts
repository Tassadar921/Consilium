import BaseRepository from '#repositories/base/base_repository';
import SimulationTurn from '#models/simulation_turn';
export default class SimulationTurnRepository extends BaseRepository<typeof SimulationTurn> {
    constructor();
    findBySimulation(simulationId: string): Promise<SimulationTurn[]>;
    findForMonth(simulationId: string, month: string): Promise<SimulationTurn | null>;
    clearPendingEvent(turnId: string, response: string | null, existingAiContext: Record<string, unknown> | null): Promise<void>;
}
