export declare const createSimulationValidator: import("@vinejs/vine").VineValidator<import("@vinejs/vine").VineObject<{
    name: import("@vinejs/vine").VineString;
    startMonth: import("@vinejs/vine").VineString;
    context: import("@vinejs/vine/schema/base/literal").OptionalModifier<import("@vinejs/vine").VineString>;
}, {
    context?: string | null | undefined;
    name: string;
    startMonth: string;
}, {
    context?: string | undefined;
    name: string;
    startMonth: string;
}, {
    context?: string | undefined;
    name: string;
    startMonth: string;
}>, Record<string, any> | undefined>;
export declare const announceValidator: import("@vinejs/vine").VineValidator<import("@vinejs/vine").VineObject<{
    text: import("@vinejs/vine").VineString;
}, {
    text: string;
}, {
    text: string;
}, {
    text: string;
}>, Record<string, any> | undefined>;
