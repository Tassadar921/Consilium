export declare const middleware: {
    auth: <Args extends [({
        guards?: (keyof import("@adonisjs/auth/types").Authenticators)[];
    } | undefined)?]>(...args: Args) => {
        name: "auth";
        reference: import("@adonisjs/core/types/common").LazyImport<import("@adonisjs/core/types/http").MiddlewareAsClass> | import("@adonisjs/core/types/http").MiddlewareAsClass;
        args: Args[0];
        handle: import("@adonisjs/core/types/http").ParsedGlobalMiddleware["handle"];
    };
    guest: <Args extends [({
        guards?: (keyof import("@adonisjs/auth/types").Authenticators)[];
    } | undefined)?]>(...args: Args) => {
        name: "guest";
        reference: import("@adonisjs/core/types/common").LazyImport<import("@adonisjs/core/types/http").MiddlewareAsClass> | import("@adonisjs/core/types/http").MiddlewareAsClass;
        args: Args[0];
        handle: import("@adonisjs/core/types/http").ParsedGlobalMiddleware["handle"];
    };
    admin: <Args extends []>(...args: Args) => {
        name: "admin";
        reference: import("@adonisjs/core/types/common").LazyImport<import("@adonisjs/core/types/http").MiddlewareAsClass> | import("@adonisjs/core/types/http").MiddlewareAsClass;
        args: Args[0];
        handle: import("@adonisjs/core/types/http").ParsedGlobalMiddleware["handle"];
    };
    honeypot: <Args extends [{
        flashKey: string;
    }]>(...args: Args) => {
        name: "honeypot";
        reference: import("@adonisjs/core/types/common").LazyImport<import("@adonisjs/core/types/http").MiddlewareAsClass> | import("@adonisjs/core/types/http").MiddlewareAsClass;
        args: Args[0];
        handle: import("@adonisjs/core/types/http").ParsedGlobalMiddleware["handle"];
    };
    terms: <Args extends []>(...args: Args) => {
        name: "terms";
        reference: import("@adonisjs/core/types/common").LazyImport<import("@adonisjs/core/types/http").MiddlewareAsClass> | import("@adonisjs/core/types/http").MiddlewareAsClass;
        args: Args[0];
        handle: import("@adonisjs/core/types/http").ParsedGlobalMiddleware["handle"];
    };
    simulationOwner: <Args extends []>(...args: Args) => {
        name: "simulationOwner";
        reference: import("@adonisjs/core/types/common").LazyImport<import("@adonisjs/core/types/http").MiddlewareAsClass> | import("@adonisjs/core/types/http").MiddlewareAsClass;
        args: Args[0];
        handle: import("@adonisjs/core/types/http").ParsedGlobalMiddleware["handle"];
    };
};
