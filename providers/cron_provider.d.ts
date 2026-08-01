import type { ApplicationService } from '@adonisjs/core/types';
export default class CronProvider {
    protected app: ApplicationService;
    constructor(app: ApplicationService);
    ready(): Promise<void>;
}
