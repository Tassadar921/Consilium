import BaseRepository from '#repositories/base/base_repository';
import SimulationAnnouncement from '#models/simulation_announcement';
export default class SimulationAnnouncementRepository extends BaseRepository<typeof SimulationAnnouncement> {
    constructor();
    findBySimulation(simulationId: string): Promise<SimulationAnnouncement[]>;
    findPendingForSimulation(simulationId: string): Promise<SimulationAnnouncement[]>;
}
