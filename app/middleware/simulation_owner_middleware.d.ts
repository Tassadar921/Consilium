import type { HttpContext } from '@adonisjs/core/http';
import type { NextFn } from '@adonisjs/core/types/http';
import SimulationRepository from '#repositories/simulation_repository';
import Simulation from '#models/simulation';
export default class SimulationOwnerMiddleware {
    private readonly simulationRepository;
    constructor(simulationRepository: SimulationRepository);
    handle(ctx: HttpContext, next: NextFn): Promise<any>;
}
declare module '@adonisjs/core/http' {
    interface HttpContext {
        simulation: Simulation;
    }
}
