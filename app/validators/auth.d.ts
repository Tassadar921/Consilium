export declare const loginValidator: import("@vinejs/vine").VineValidator<import("@vinejs/vine").VineObject<{
    email: import("@vinejs/vine").VineString;
    password: import("@vinejs/vine").VineString;
    acceptTerms: import("@vinejs/vine/schema/base/literal").OptionalModifier<import("@vinejs/vine").VineBoolean>;
}, {
    acceptTerms?: string | number | boolean | null | undefined;
    email: string;
    password: string;
}, {
    acceptTerms?: boolean | undefined;
    email: string;
    password: string;
}, {
    acceptTerms?: boolean | undefined;
    email: string;
    password: string;
}>, Record<string, any> | undefined>;
export declare const forgotPasswordValidator: import("@vinejs/vine").VineValidator<import("@vinejs/vine").VineObject<{
    email: import("@vinejs/vine").VineString;
}, {
    email: string;
}, {
    email: string;
}, {
    email: string;
}>, Record<string, any> | undefined>;
