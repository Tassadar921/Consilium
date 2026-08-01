import BaseRepository from '#repositories/base/base_repository';
import SimulationAnnouncement from '#models/simulation_announcement';

export default class SimulationAnnouncementRepository extends BaseRepository<typeof SimulationAnnouncement> {
    constructor() {
        super(SimulationAnnouncement);
    }

    async findBySimulation(simulationId: string): Promise<SimulationAnnouncement[]> {
        return SimulationAnnouncement.query().where('simulation_id', simulationId).orderBy('announced_at_month', 'asc').orderBy('created_at', 'asc');
    }

    async findPendingForSimulation(simulationId: string): Promise<SimulationAnnouncement[]> {
        return SimulationAnnouncement.query().where('simulation_id', simulationId).where('status', 'pending').orderBy('created_at', 'asc');
    }
}
