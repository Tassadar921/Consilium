import UserRoleEnum from '#types/enum/user_role_enum';
export declare const indexUserValidator: import("@vinejs/vine").VineValidator<import("@vinejs/vine").VineObject<{
    page: import("@vinejs/vine/schema/base/literal").OptionalModifier<import("@vinejs/vine").VineNumber>;
    sort: import("@vinejs/vine/schema/base/literal").OptionalModifier<import("@vinejs/vine").VineEnum<readonly ["username", "email", "createdAt"]>>;
    dir: import("@vinejs/vine/schema/base/literal").OptionalModifier<import("@vinejs/vine").VineEnum<readonly ["asc", "desc"]>>;
    search: import("@vinejs/vine/schema/base/literal").OptionalModifier<import("@vinejs/vine").VineString>;
}, {
    sort?: "email" | "createdAt" | "username" | null | undefined;
    search?: string | null | undefined;
    page?: string | number | null | undefined;
    dir?: "asc" | "desc" | null | undefined;
}, {
    sort?: "email" | "createdAt" | "username" | undefined;
    search?: string | undefined;
    page?: number | undefined;
    dir?: "asc" | "desc" | undefined;
}, {
    sort?: "email" | "createdAt" | "username" | undefined;
    search?: string | undefined;
    page?: number | undefined;
    dir?: "asc" | "desc" | undefined;
}>, Record<string, any> | undefined>;
export declare const updateUserValidator: import("@vinejs/vine").VineValidator<import("@vinejs/vine").VineObject<{
    username: import("@vinejs/vine").VineString;
    role: import("@vinejs/vine").VineEnum<UserRoleEnum[]>;
    enabled: import("@vinejs/vine").VineBoolean;
}, {
    enabled: string | number | boolean;
    role: UserRoleEnum;
    username: string;
}, {
    enabled: boolean;
    role: UserRoleEnum;
    username: string;
}, {
    enabled: boolean;
    role: UserRoleEnum;
    username: string;
}>, Record<string, any> | undefined>;
