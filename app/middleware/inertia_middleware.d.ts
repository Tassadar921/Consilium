import type { HttpContext } from '@adonisjs/core/http';
import type { NextFn } from '@adonisjs/core/types/http';
import TermsVersionRepository from '#repositories/terms_version_repository';
import BaseInertiaMiddleware from '@adonisjs/inertia/inertia_middleware';
export default class InertiaMiddleware extends BaseInertiaMiddleware {
    private readonly termsVersionRepository;
    constructor(termsVersionRepository: TermsVersionRepository);
    share(ctx: HttpContext): Promise<{
        errors: import("@adonisjs/inertia/types").AlwaysProp<Record<string, string> | {
            [errorBag: string]: Record<string, string>;
        }>;
        flash: import("@adonisjs/inertia/types").AlwaysProp<{
            error: any;
            success: any;
            requireTermsAcceptance: any;
        }>;
        user: import("@adonisjs/inertia/types").AlwaysProp<{
            id: string;
            email: string;
            username: string;
            role: string;
            enabled: boolean;
            acceptedTermsAt: string | null;
            createdAt: string;
            updatedAt: string | null;
        } | undefined>;
        termsOutdated: import("@adonisjs/inertia/types").AlwaysProp<boolean>;
        termsDeactivated: import("@adonisjs/inertia/types").AlwaysProp<boolean>;
    }>;
    handle(ctx: HttpContext, next: NextFn): Promise<any>;
}
declare module '@adonisjs/inertia/types' {
    type MiddlewareSharedProps = InferSharedProps<InertiaMiddleware>;
    interface SharedProps extends MiddlewareSharedProps {
    }
}
