import BaseRepository from '#repositories/base/base_repository';
import AiUsageLog from '#models/ai_usage_log';

export default class AiUsageLogRepository extends BaseRepository<typeof AiUsageLog> {
    constructor() {
        super(AiUsageLog);
    }

    async findByUser(userId: string): Promise<AiUsageLog[]> {
        return AiUsageLog.query().where('user_id', userId).orderBy('created_at', 'desc');
    }
}
