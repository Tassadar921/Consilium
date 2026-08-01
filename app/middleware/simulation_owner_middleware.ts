import type { HttpContext } from '@adonisjs/core/http';
import type { NextFn } from '@adonisjs/core/types/http';
import { inject } from '@adonisjs/core';
import SimulationRepository from '#repositories/simulation_repository';
import Simulation from '#models/simulation';

@inject()
export default class SimulationOwnerMiddleware {
    constructor(private readonly simulationRepository: SimulationRepository) {}

    async handle(ctx: HttpContext, next: NextFn) {
        const simulation = await this.simulationRepository.find(ctx.params.id);

        if (!simulation || simulation.userId !== ctx.auth.user!.id) {
            if (ctx.request.method() === 'GET') return ctx.inertia.render('errors/not_found', {});
            return ctx.response.notFound();
        }

        ctx.simulation = simulation;

        return next();
    }
}

declare module '@adonisjs/core/http' {
    export interface HttpContext {
        simulation: Simulation;
    }
}
