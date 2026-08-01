var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { BaseModel, column } from '@adonisjs/lucid/orm';
export class SimulationAnnouncementSchema extends BaseModel {
    static $columns = ['aiContext', 'announcedAtMonth', 'createdAt', 'id', 'immediateReaction', 'reactionIndicators', 'simulationId', 'status', 'text', 'updatedAt'];
    $columns = SimulationAnnouncementSchema.$columns;
}
__decorate([
    column()
], SimulationAnnouncementSchema.prototype, "aiContext", void 0);
__decorate([
    column()
], SimulationAnnouncementSchema.prototype, "announcedAtMonth", void 0);
__decorate([
    column.dateTime({ autoCreate: true })
], SimulationAnnouncementSchema.prototype, "createdAt", void 0);
__decorate([
    column({ isPrimary: true })
], SimulationAnnouncementSchema.prototype, "id", void 0);
__decorate([
    column()
], SimulationAnnouncementSchema.prototype, "immediateReaction", void 0);
__decorate([
    column()
], SimulationAnnouncementSchema.prototype, "reactionIndicators", void 0);
__decorate([
    column()
], SimulationAnnouncementSchema.prototype, "simulationId", void 0);
__decorate([
    column()
], SimulationAnnouncementSchema.prototype, "status", void 0);
__decorate([
    column()
], SimulationAnnouncementSchema.prototype, "text", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true })
], SimulationAnnouncementSchema.prototype, "updatedAt", void 0);
export class SimulationTurnSchema extends BaseModel {
    static $columns = ['aiContext', 'createdAt', 'events', 'id', 'indicators', 'month', 'narrative', 'pendingEvent', 'simulationId', 'updatedAt'];
    $columns = SimulationTurnSchema.$columns;
}
__decorate([
    column()
], SimulationTurnSchema.prototype, "aiContext", void 0);
__decorate([
    column.dateTime({ autoCreate: true })
], SimulationTurnSchema.prototype, "createdAt", void 0);
__decorate([
    column()
], SimulationTurnSchema.prototype, "events", void 0);
__decorate([
    column({ isPrimary: true })
], SimulationTurnSchema.prototype, "id", void 0);
__decorate([
    column()
], SimulationTurnSchema.prototype, "indicators", void 0);
__decorate([
    column()
], SimulationTurnSchema.prototype, "month", void 0);
__decorate([
    column()
], SimulationTurnSchema.prototype, "narrative", void 0);
__decorate([
    column()
], SimulationTurnSchema.prototype, "pendingEvent", void 0);
__decorate([
    column()
], SimulationTurnSchema.prototype, "simulationId", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true })
], SimulationTurnSchema.prototype, "updatedAt", void 0);
export class SimulationSchema extends BaseModel {
    static $columns = ['context', 'createdAt', 'currentMonth', 'id', 'name', 'startMonth', 'status', 'updatedAt', 'userId'];
    $columns = SimulationSchema.$columns;
}
__decorate([
    column()
], SimulationSchema.prototype, "context", void 0);
__decorate([
    column.dateTime({ autoCreate: true })
], SimulationSchema.prototype, "createdAt", void 0);
__decorate([
    column()
], SimulationSchema.prototype, "currentMonth", void 0);
__decorate([
    column({ isPrimary: true })
], SimulationSchema.prototype, "id", void 0);
__decorate([
    column()
], SimulationSchema.prototype, "name", void 0);
__decorate([
    column()
], SimulationSchema.prototype, "startMonth", void 0);
__decorate([
    column()
], SimulationSchema.prototype, "status", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true })
], SimulationSchema.prototype, "updatedAt", void 0);
__decorate([
    column()
], SimulationSchema.prototype, "userId", void 0);
export class TermsVersionSchema extends BaseModel {
    static $columns = ['createdAt', 'gracePeriodDays', 'id', 'invalidatedAt', 'note', 'updatedAt'];
    $columns = TermsVersionSchema.$columns;
}
__decorate([
    column.dateTime({ autoCreate: true })
], TermsVersionSchema.prototype, "createdAt", void 0);
__decorate([
    column()
], TermsVersionSchema.prototype, "gracePeriodDays", void 0);
__decorate([
    column({ isPrimary: true })
], TermsVersionSchema.prototype, "id", void 0);
__decorate([
    column.dateTime()
], TermsVersionSchema.prototype, "invalidatedAt", void 0);
__decorate([
    column()
], TermsVersionSchema.prototype, "note", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true })
], TermsVersionSchema.prototype, "updatedAt", void 0);
export class UserTokenSchema extends BaseModel {
    static $columns = ['createdAt', 'expiresAt', 'id', 'tokenHash', 'type', 'userId'];
    $columns = UserTokenSchema.$columns;
}
__decorate([
    column.dateTime({ autoCreate: true })
], UserTokenSchema.prototype, "createdAt", void 0);
__decorate([
    column.dateTime()
], UserTokenSchema.prototype, "expiresAt", void 0);
__decorate([
    column({ isPrimary: true })
], UserTokenSchema.prototype, "id", void 0);
__decorate([
    column()
], UserTokenSchema.prototype, "tokenHash", void 0);
__decorate([
    column()
], UserTokenSchema.prototype, "type", void 0);
__decorate([
    column()
], UserTokenSchema.prototype, "userId", void 0);
export class UserSchema extends BaseModel {
    static $columns = ['acceptedTermsAt', 'createdAt', 'deletionWarningSentAt', 'email', 'enabled', 'id', 'lastLoginAt', 'password', 'role', 'updatedAt', 'username'];
    $columns = UserSchema.$columns;
}
__decorate([
    column.dateTime()
], UserSchema.prototype, "acceptedTermsAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true })
], UserSchema.prototype, "createdAt", void 0);
__decorate([
    column.dateTime()
], UserSchema.prototype, "deletionWarningSentAt", void 0);
__decorate([
    column()
], UserSchema.prototype, "email", void 0);
__decorate([
    column()
], UserSchema.prototype, "enabled", void 0);
__decorate([
    column({ isPrimary: true })
], UserSchema.prototype, "id", void 0);
__decorate([
    column.dateTime()
], UserSchema.prototype, "lastLoginAt", void 0);
__decorate([
    column({ serializeAs: null })
], UserSchema.prototype, "password", void 0);
__decorate([
    column()
], UserSchema.prototype, "role", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true })
], UserSchema.prototype, "updatedAt", void 0);
__decorate([
    column()
], UserSchema.prototype, "username", void 0);
