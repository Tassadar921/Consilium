declare const mailConfig: import("@adonisjs/core/types").ConfigProvider<import("@adonisjs/mail/types").MailerConfig & {
    default?: "brevo" | undefined;
    mailers: {
        brevo: () => import("@adonisjs/mail/transports/brevo").BrevoTransport;
    };
}>;
export default mailConfig;
declare module '@adonisjs/mail/types' {
    interface MailersList extends InferMailers<typeof mailConfig> {
    }
}
