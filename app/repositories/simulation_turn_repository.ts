import BaseRepository from '#repositories/base/base_repository';
import SimulationTurn from '#models/simulation_turn';
import { DEFAULT_REGIMES, normalizeRegimes, type RegimeKey } from '#types/simulation_regimes';

export default class SimulationTurnRepository extends BaseRepository<typeof SimulationTurn> {
    constructor() {
        super(SimulationTurn);
    }

    async findBySimulation(simulationId: string): Promise<SimulationTurn[]> {
        return SimulationTurn.query().where('simulation_id', simulationId).orderBy('month', 'asc');
    }

    /** Régimes du mois en cours de chaque simulation, par identifiant de simulation. */
    async currentRegimesBySimulation(simulationIds: string[]): Promise<Map<string, RegimeKey[]>> {
        if (!simulationIds.length) return new Map();
        const turns = await SimulationTurn.query()
            .select('simulation_turns.simulation_id', 'simulation_turns.regimes')
            .join('simulations', 'simulations.id', 'simulation_turns.simulation_id')
            .whereIn('simulation_turns.simulation_id', simulationIds)
            .whereColumn('simulation_turns.month', 'simulations.current_month');
        return new Map(turns.map((turn) => [turn.simulationId, normalizeRegimes(turn.regimes) ?? DEFAULT_REGIMES]));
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
