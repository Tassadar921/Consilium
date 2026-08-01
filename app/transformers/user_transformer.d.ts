import type User from '#models/user';
import { BaseTransformer } from '@adonisjs/core/transformers';
export default class UserTransformer extends BaseTransformer<User> {
    toObject(): {
        id: string;
        email: string;
        username: string;
        role: string;
        enabled: boolean;
        acceptedTermsAt: string | null;
        createdAt: string;
        updatedAt: string | null;
    };
}
