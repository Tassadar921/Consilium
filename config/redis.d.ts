declare const redisConfig: {
    connection: "main" | "limiter";
    connections: {
        main: {
            host: string;
            port: number;
            password: string;
            db: number;
            keyPrefix: string;
            retryStrategy(times: number): number | null;
        };
        limiter: {
            host: string;
            port: number;
            password: string;
            db: number;
            keyPrefix: string;
            retryStrategy(times: number): number | null;
        };
    };
};
export default redisConfig;
declare module '@adonisjs/redis/types' {
    interface RedisConnections extends InferConnections<typeof redisConfig> {
    }
}
