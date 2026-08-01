import { HttpContext } from '@adonisjs/core/http';
import SimulationRepository from '#repositories/simulation_repository';
import SimulationTurnRepository from '#repositories/simulation_turn_repository';
import SimulationAnnouncementRepository from '#repositories/simulation_announcement_repository';
import SimulatorService from '#services/simulator_service';
export default class SimulatorController {
    private readonly simulationRepository;
    private readonly turnRepository;
    private readonly announcementRepository;
    private readonly simulatorService;
    constructor(simulationRepository?: SimulationRepository, turnRepository?: SimulationTurnRepository, announcementRepository?: SimulationAnnouncementRepository, simulatorService?: SimulatorService);
    index({ inertia, auth }: HttpContext): Promise<string | import("@adonisjs/inertia/types").PageObject<never>>;
    store({ request, response, auth }: HttpContext): Promise<void>;
    show({ inertia, simulation }: HttpContext): Promise<string | import("@adonisjs/inertia/types").PageObject<never>>;
    announce({ request, response, simulation }: HttpContext): Promise<{
        __response: {
            id: string;
            text: string;
            announcedAtMonth: string;
        };
        __status: 200;
    }>;
    uploadAnnouncement({ request, response, simulation }: HttpContext): Promise<{
        __response: {
            error: string;
        };
        __status: 400;
    } | {
        __response: {
            id: string;
            text: string;
            announcedAtMonth: string;
        };
        __status: 200;
    }>;
    updateAnnouncement({ request, response, params, simulation }: HttpContext): Promise<{
        __response: unknown;
        __status: 404;
    } | {
        __response: {
            error: string;
        };
        __status: 400;
    } | {
        __response: {
            id: string;
            text: string;
        };
        __status: 200;
    }>;
    destroyAnnouncement({ response, params, simulation }: HttpContext): Promise<{
        __response: unknown;
        __status: 404;
    } | {
        __response: {
            error: string;
        };
        __status: 400;
    } | {
        __response: unknown;
        __status: 204;
    }>;
    nextMonth({ response, simulation }: HttpContext): Promise<{
        __response: {
            error: string;
        };
        __status: 400;
    } | {
        __response: {
            error: string;
        };
        __status: 500;
    } | {
        __response: {
            month: string;
            indicators: import("../models/simulation_turn").SimulationIndicators;
            narrative: string;
            events: import("../models/simulation_turn").SimulationEvent[];
            pendingEvent: import("../models/simulation_turn").PendingEvent | null;
            currentTurnId: string;
        };
        __status: 200;
    }>;
    respondEvent({ request, response, simulation }: HttpContext): Promise<{
        __response: unknown;
        __status: 404;
    } | {
        __response: {
            announcementId: string | null;
        };
        __status: 200;
    }>;
    advisor({ request, response, simulation }: HttpContext): Promise<{
        __response: {
            error: string;
        };
        __status: 400;
    } | undefined>;
    destroy({ response, simulation }: HttpContext): Promise<void>;
}
