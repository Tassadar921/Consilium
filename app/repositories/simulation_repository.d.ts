import BaseRepository from '#repositories/base/base_repository';
import Simulation from '#models/simulation';
export default class SimulationRepository extends BaseRepository<typeof Simulation> {
    constructor();
    findByUser(userId: string): Promise<Simulation[]>;
}
