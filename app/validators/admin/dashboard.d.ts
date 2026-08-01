export declare const invalidateTermsValidator: import("@vinejs/vine").VineValidator<import("@vinejs/vine").VineObject<{
    gracePeriodDays: import("@vinejs/vine").VineNumber;
    note: import("@vinejs/vine/schema/base/literal").NullableModifier<import("@vinejs/vine/schema/base/literal").OptionalModifier<import("@vinejs/vine").VineString>>;
}, {
    note?: string | null | undefined;
    gracePeriodDays: string | number;
}, {
    note?: string | null | undefined;
    gracePeriodDays: number;
}, {
    note?: string | null | undefined;
    gracePeriodDays: number;
}>, Record<string, any> | undefined>;
