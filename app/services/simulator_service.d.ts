import type { SimulationIndicators, SimulationEvent, PendingEvent } from '#models/simulation_turn';
import type Simulation from '#models/simulation';
import type SimulationTurn from '#models/simulation_turn';
import type SimulationAnnouncement from '#models/simulation_announcement';
export type AdvanceMonthResult = {
    indicators: SimulationIndicators;
    narrative: string;
    events: SimulationEvent[];
    aiContext: Record<string, unknown>;
    pendingEvent: PendingEvent | null;
};
export default class SimulatorService {
    private client;
    constructor();
    getInitialIndicators(): SimulationIndicators;
    streamAdvisor(simulation: Simulation, turns: SimulationTurn[], announcements: SimulationAnnouncement[], messages: Array<{
        role: 'user' | 'assistant';
        content: string;
    }>): AsyncGenerator<string>;
    advanceMonth(simulation: Simulation, currentTurn: SimulationTurn, nextMonth: string, allTurns: SimulationTurn[], pendingAnnouncements: SimulationAnnouncement[]): Promise<AdvanceMonthResult>;
    private buildAdvisorSystemPrompt;
    private formatIndicatorsShort;
    private buildSystemPrompt;
    private formatIndicators;
    private parseJson;
    private formatMonth;
    private monthsDiff;
    static incrementMonth(month: string): string;
}
