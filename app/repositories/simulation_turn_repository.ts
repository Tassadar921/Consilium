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

    async resolvePendingEvent(turn: SimulationTurn, eventId: string, response: string | null): Promise<{ title: string } | null> {
        const event = turn.pendingEvents.find((e) => e.id === eventId);
        if (!event) return null;

        turn.pendingEvents = turn.pendingEvents.filter((e) => e.id !== eventId);
        turn.aiContext = {
            ...(turn.aiContext ?? {}),
            pendingEventOutcomes: {
                ...((turn.aiContext?.pendingEventOutcomes as Record<string, unknown>) ?? {}),
                [eventId]: { title: event.title, response },
            },
        };
        await turn.save();

        return { title: event.title };
    }
}
