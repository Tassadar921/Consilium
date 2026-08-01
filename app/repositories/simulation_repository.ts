import BaseRepository from '#repositories/base/base_repository';
import Simulation from '#models/simulation';

export default class SimulationRepository extends BaseRepository<typeof Simulation> {
    constructor() {
        super(Simulation);
    }

    async findByUser(userId: string): Promise<Simulation[]> {
        return Simulation.query().where('user_id', userId).orderBy('created_at', 'desc');
    }
}
