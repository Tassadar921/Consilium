var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm';
import Simulation from '#models/simulation';
export default class SimulationTurn extends BaseModel {
    static table = 'simulation_turns';
}
__decorate([
    column({ isPrimary: true })
], SimulationTurn.prototype, "id", void 0);
__decorate([
    column()
], SimulationTurn.prototype, "simulationId", void 0);
__decorate([
    column()
], SimulationTurn.prototype, "month", void 0);
__decorate([
    column({
        prepare: (v) => JSON.stringify(v),
        consume: (v) => (typeof v === 'string' ? JSON.parse(v) : v),
    })
], SimulationTurn.prototype, "indicators", void 0);
__decorate([
    column()
], SimulationTurn.prototype, "narrative", void 0);
__decorate([
    column({
        prepare: (v) => JSON.stringify(v),
        consume: (v) => (typeof v === 'string' ? JSON.parse(v) : v),
    })
], SimulationTurn.prototype, "events", void 0);
__decorate([
    column({
        prepare: (v) => JSON.stringify(v),
        consume: (v) => (typeof v === 'string' ? JSON.parse(v) : v),
    })
], SimulationTurn.prototype, "aiContext", void 0);
__decorate([
    column({
        prepare: (v) => (v ? JSON.stringify(v) : null),
        consume: (v) => (typeof v === 'string' ? JSON.parse(v) : v),
    })
], SimulationTurn.prototype, "pendingEvent", void 0);
__decorate([
    column.dateTime({ autoCreate: true })
], SimulationTurn.prototype, "createdAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true })
], SimulationTurn.prototype, "updatedAt", void 0);
__decorate([
    belongsTo(() => Simulation, { foreignKey: 'simulationId' })
], SimulationTurn.prototype, "simulation", void 0);
