import { BarChart2, Home, Users } from '@lucide/vue';
export const getItems = (t) => [
    { title: t('admin.layout.menu.dashboard'), route: 'admin.dashboard', icon: BarChart2, exact: true },
    { title: t('admin.layout.menu.users'), route: 'admin.users.index', icon: Users },
];
export const getFooterItems = (t) => [{ title: t('admin.layout.menu.home'), route: 'simulator.index', icon: Home }];
