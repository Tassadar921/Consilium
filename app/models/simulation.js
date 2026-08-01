var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { BaseModel, column, hasMany } from '@adonisjs/lucid/orm';
import SimulationTurn from '#models/simulation_turn';
import SimulationAnnouncement from '#models/simulation_announcement';
export default class Simulation extends BaseModel {
    static table = 'simulations';
}
__decorate([
    column({ isPrimary: true })
], Simulation.prototype, "id", void 0);
__decorate([
    column()
], Simulation.prototype, "userId", void 0);
__decorate([
    column()
], Simulation.prototype, "name", void 0);
__decorate([
    column()
], Simulation.prototype, "status", void 0);
__decorate([
    column()
], Simulation.prototype, "startMonth", void 0);
__decorate([
    column()
], Simulation.prototype, "currentMonth", void 0);
__decorate([
    column()
], Simulation.prototype, "context", void 0);
__decorate([
    column.dateTime({ autoCreate: true })
], Simulation.prototype, "createdAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true })
], Simulation.prototype, "updatedAt", void 0);
__decorate([
    hasMany(() => SimulationTurn, { foreignKey: 'simulationId' })
], Simulation.prototype, "turns", void 0);
__decorate([
    hasMany(() => SimulationAnnouncement, { foreignKey: 'simulationId' })
], Simulation.prototype, "announcements", void 0);
