export declare const registerValidator: import("@vinejs/vine").VineValidator<import("@vinejs/vine").VineObject<{
    username: import("@vinejs/vine").VineString;
    email: import("@vinejs/vine").VineString;
    password: import("@vinejs/vine").VineString;
    passwordConfirmation: import("@vinejs/vine").VineString;
    acceptedTerms: import("@vinejs/vine").VineBoolean;
}, {
    email: string;
    password: string;
    username: string;
    passwordConfirmation: string;
    acceptedTerms: string | number | boolean;
}, {
    email: string;
    password: string;
    username: string;
    passwordConfirmation: string;
    acceptedTerms: boolean;
}, {
    email: string;
    password: string;
    username: string;
    passwordConfirmation: string;
    acceptedTerms: boolean;
}>, Record<string, any> | undefined>;
