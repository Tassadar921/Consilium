import { BaseModel } from '@adonisjs/lucid/orm';
import { DateTime } from 'luxon';
export declare class SimulationAnnouncementSchema extends BaseModel {
    static $columns: readonly ["aiContext", "announcedAtMonth", "createdAt", "id", "immediateReaction", "reactionIndicators", "simulationId", "status", "text", "updatedAt"];
    $columns: readonly ["aiContext", "announcedAtMonth", "createdAt", "id", "immediateReaction", "reactionIndicators", "simulationId", "status", "text", "updatedAt"];
    aiContext: any | null;
    announcedAtMonth: string;
    createdAt: DateTime;
    id: string;
    immediateReaction: string | null;
    reactionIndicators: any | null;
    simulationId: string;
    status: string;
    text: string;
    updatedAt: DateTime | null;
}
export declare class SimulationTurnSchema extends BaseModel {
    static $columns: readonly ["aiContext", "createdAt", "events", "id", "indicators", "month", "narrative", "pendingEvent", "simulationId", "updatedAt"];
    $columns: readonly ["aiContext", "createdAt", "events", "id", "indicators", "month", "narrative", "pendingEvent", "simulationId", "updatedAt"];
    aiContext: any | null;
    createdAt: DateTime;
    events: any;
    id: string;
    indicators: any;
    month: string;
    narrative: string;
    pendingEvent: any | null;
    simulationId: string;
    updatedAt: DateTime | null;
}
export declare class SimulationSchema extends BaseModel {
    static $columns: readonly ["context", "createdAt", "currentMonth", "id", "name", "startMonth", "status", "updatedAt", "userId"];
    $columns: readonly ["context", "createdAt", "currentMonth", "id", "name", "startMonth", "status", "updatedAt", "userId"];
    context: string | null;
    createdAt: DateTime;
    currentMonth: string;
    id: string;
    name: string;
    startMonth: string;
    status: string;
    updatedAt: DateTime | null;
    userId: string;
}
export declare class TermsVersionSchema extends BaseModel {
    static $columns: readonly ["createdAt", "gracePeriodDays", "id", "invalidatedAt", "note", "updatedAt"];
    $columns: readonly ["createdAt", "gracePeriodDays", "id", "invalidatedAt", "note", "updatedAt"];
    createdAt: DateTime;
    gracePeriodDays: number;
    id: string;
    invalidatedAt: DateTime;
    note: string | null;
    updatedAt: DateTime | null;
}
export declare class UserTokenSchema extends BaseModel {
    static $columns: readonly ["createdAt", "expiresAt", "id", "tokenHash", "type", "userId"];
    $columns: readonly ["createdAt", "expiresAt", "id", "tokenHash", "type", "userId"];
    createdAt: DateTime;
    expiresAt: DateTime;
    id: string;
    tokenHash: string;
    type: string;
    userId: string;
}
export declare class UserSchema extends BaseModel {
    static $columns: readonly ["acceptedTermsAt", "createdAt", "deletionWarningSentAt", "email", "enabled", "id", "lastLoginAt", "password", "role", "updatedAt", "username"];
    $columns: readonly ["acceptedTermsAt", "createdAt", "deletionWarningSentAt", "email", "enabled", "id", "lastLoginAt", "password", "role", "updatedAt", "username"];
    acceptedTermsAt: DateTime | null;
    createdAt: DateTime;
    deletionWarningSentAt: DateTime | null;
    email: string;
    enabled: boolean | null;
    id: string;
    lastLoginAt: DateTime | null;
    password: string | null;
    role: string;
    updatedAt: DateTime | null;
    username: string;
}
