import type { Component } from 'vue';
import type { useI18n } from 'vue-i18n';
import type { urlFor } from '~/client';
type RouteName = Parameters<typeof urlFor>[0];
export type MenuItem = {
    title: string;
    route: RouteName;
    icon: Component;
    exact?: boolean;
};
export declare const getItems: (t: ReturnType<typeof useI18n>["t"]) => MenuItem[];
export declare const getFooterItems: (t: ReturnType<typeof useI18n>["t"]) => MenuItem[];
export {};
