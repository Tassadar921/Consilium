var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm';
import User from '#models/user';
export default class UserToken extends BaseModel {
    static table = 'user_tokens';
}
__decorate([
    column({ isPrimary: true })
], UserToken.prototype, "id", void 0);
__decorate([
    column()
], UserToken.prototype, "userId", void 0);
__decorate([
    column()
], UserToken.prototype, "type", void 0);
__decorate([
    column()
], UserToken.prototype, "tokenHash", void 0);
__decorate([
    column.dateTime()
], UserToken.prototype, "expiresAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true })
], UserToken.prototype, "createdAt", void 0);
__decorate([
    belongsTo(() => User, { foreignKey: 'userId' })
], UserToken.prototype, "user", void 0);
