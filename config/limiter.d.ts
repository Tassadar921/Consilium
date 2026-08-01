declare const limiterConfig: import("@adonisjs/core/types").ConfigProvider<{
    default: "memory" | "redis";
    stores: {
        redis: import("@adonisjs/limiter/types").LimiterManagerStoreFactory;
        memory: import("@adonisjs/limiter/types").LimiterManagerStoreFactory;
    };
}>;
export default limiterConfig;
declare module '@adonisjs/limiter/types' {
    interface LimitersList extends InferLimiters<typeof limiterConfig> {
    }
}
