var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm';
import Simulation from '#models/simulation';
export default class SimulationAnnouncement extends BaseModel {
    static table = 'simulation_announcements';
}
__decorate([
    column({ isPrimary: true })
], SimulationAnnouncement.prototype, "id", void 0);
__decorate([
    column()
], SimulationAnnouncement.prototype, "simulationId", void 0);
__decorate([
    column()
], SimulationAnnouncement.prototype, "announcedAtMonth", void 0);
__decorate([
    column()
], SimulationAnnouncement.prototype, "text", void 0);
__decorate([
    column()
], SimulationAnnouncement.prototype, "immediateReaction", void 0);
__decorate([
    column({
        prepare: (v) => JSON.stringify(v),
        consume: (v) => (typeof v === 'string' ? JSON.parse(v) : v),
    })
], SimulationAnnouncement.prototype, "reactionIndicators", void 0);
__decorate([
    column()
], SimulationAnnouncement.prototype, "status", void 0);
__decorate([
    column({
        prepare: (v) => JSON.stringify(v),
        consume: (v) => (typeof v === 'string' ? JSON.parse(v) : v),
    })
], SimulationAnnouncement.prototype, "aiContext", void 0);
__decorate([
    column.dateTime({ autoCreate: true })
], SimulationAnnouncement.prototype, "createdAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true })
], SimulationAnnouncement.prototype, "updatedAt", void 0);
__decorate([
    belongsTo(() => Simulation, { foreignKey: 'simulationId' })
], SimulationAnnouncement.prototype, "simulation", void 0);
