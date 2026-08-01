export declare function createI18nInstance(locale: string): import("vue-i18n").I18n<{
    fr: {
        title: string;
        home: {
            title: string;
            subtitle: string;
            enter: string;
            login: string;
            register: string;
        };
        layout: {
            nav: {
                label: string;
                home: string;
                menu: string;
                login: string;
                account: string;
                simulator: string;
            };
            theme: {
                enableDark: string;
                enableLight: string;
            };
            footer: {
                "rm-language": string;
                legal: string;
                terms: string;
            };
        };
        terms: {
            title: string;
            lastUpdated: string;
            outdatedBanner: string;
            deactivatedBanner: string;
            reaccept: string;
            acceptSuccess: string;
            object: {
                title: string;
                content: string;
            };
            access: {
                title: string;
                content: string;
            };
            data: {
                title: string;
                content: string;
            };
            account: {
                title: string;
                content: string;
            };
            responsibility: {
                title: string;
                content: string;
            };
            changes: {
                title: string;
                content: string;
            };
            law: {
                title: string;
                content: string;
            };
        };
        auth: {
            login: {
                title: string;
                subtitle: string;
                email: string;
                password: string;
                submit: string;
                noAccount: string;
                register: string;
                forgotPassword: string;
                acceptTerms: string;
                termsLink: string;
            };
            forgotPassword: {
                title: string;
                subtitle: string;
                email: string;
                submit: string;
                backToLogin: string;
            };
            register: {
                title: string;
                subtitle: string;
                username: string;
                email: string;
                password: string;
                confirmation: string;
                mismatch: string;
                submit: string;
                hasAccount: string;
                login: string;
                acceptTerms: string;
                termsLink: string;
                rules: {
                    length: string;
                    upper: string;
                    lower: string;
                    digit: string;
                    special: string;
                };
            };
        };
        passwordReset: {
            title: string;
            password: string;
            confirmation: string;
            mismatch: string;
            submit: string;
            rules: {
                length: string;
                upper: string;
                lower: string;
                digit: string;
                special: string;
            };
        };
        profile: {
            title: string;
            username: string;
            email: string;
            memberSince: string;
            lastUpdate: string;
            save: string;
            resetPassword: string;
            resetPasswordSending: string;
            dropdown: string;
            exportData: string;
            deleteAccount: string;
            deleteAccountConfirm: {
                title: string;
                description: string;
                cancel: string;
                confirm: string;
            };
        };
        errors: {
            notFound: {
                title: string;
                description: string;
                back: string;
            };
        };
        admin: {
            title: string;
            layout: {
                logout: string;
                menu: {
                    home: string;
                    dashboard: string;
                    users: string;
                };
            };
            dashboard: {
                title: string;
                invalidateTerms: string;
                invalidateTermsConfirm: {
                    title: string;
                    description: string;
                    gracePeriodDays: string;
                    gracePeriodDaysHint: string;
                    note: string;
                    notePlaceholder: string;
                    cancel: string;
                    confirm: string;
                };
            };
            users: {
                title: string;
                table: {
                    username: string;
                    email: string;
                    role: string;
                    enabled: string;
                    acceptedTerms: string;
                    createdAt: string;
                    actions: string;
                    view: string;
                    userCount: string;
                    empty: string;
                };
                show: {
                    title: string;
                    back: string;
                    save: string;
                    export: string;
                    resetPassword: string;
                    fields: {
                        username: string;
                        email: string;
                        role: string;
                        enabled: string;
                        acceptedTerms: string;
                        id: string;
                        createdAt: string;
                        updatedAt: string;
                        roles: {
                            admin: string;
                            user: string;
                        };
                    };
                };
            };
        };
        legal: {
            title: string;
            editor: {
                title: string;
                label: string;
                contact: string;
            };
            hosting: {
                title: string;
                description: string;
            };
            cookies: {
                title: string;
                intro: string;
                table: {
                    name: string;
                    purpose: string;
                    duration: string;
                };
                session: string;
                csrf: string;
                sessionDuration: string;
            };
            data: {
                title: string;
                visitors: string;
                members: string;
                basis: string;
                retention: string;
                rights: string;
                cnil: string;
            };
        };
        simulator: {
            pageTitle: string;
            description: string;
            new: string;
            deleteConfirm: string;
            startedIn: string;
            currentMonth: string;
            nextMonth: string;
            goToCurrentMonth: string;
            empty: string;
            create: {
                title: string;
                name: string;
                namePlaceholder: string;
                startMonth: string;
                context: string;
                contextPlaceholder: string;
                cancel: string;
                submit: string;
            };
            status: {
                active: string;
                ended: string;
                lost: string;
            };
            indicators: {
                popularity: string;
                institutional_trust: string;
                diplomatic_influence: string;
                gdp_growth: string;
                unemployment: string;
                inflation: string;
                purchasing_power: string;
                trade_balance: string;
                deficit_pct_gdp: string;
                debt_pct_gdp: string;
                sovereign_spread: string;
                social_tension: string;
                security_index: string;
                business_confidence: string;
                consumer_confidence: string;
                energy_independence: string;
                inequality_index: string;
                healthcare_quality: string;
                education_index: string;
                housing_affordability: string;
            };
            chronicle: string;
            events: {
                title: string;
                types: {
                    economic: string;
                    political: string;
                    social: string;
                    international: string;
                    environmental: string;
                };
            };
            measures: {
                planned: string;
                willBeProcessed: string;
                announced: string;
                none: string;
                cancel: string;
                validate: string;
                add: string;
                importFile: string;
                placeholder: string;
            };
            pendingEvent: {
                title: string;
                advisorLabel: string;
                responsePlaceholder: string;
                respond: string;
                skip: string;
            };
            advisor: {
                title: string;
                empty: string;
                recommendations: string;
                risks: string;
                balance: string;
                placeholder: string;
                recommendationsPrompt: string;
                risksPrompt: string;
                balancePrompt: string;
            };
        };
    };
}, {}, {}, string, false>;
export declare function makeTitle(pageTitle: string | null, appName: string): string;
