globalThis.__VUE_PROD_DEVTOOLS__ = false;
import { client } from '~/client';
import Layout from '~/layouts/default.vue';
import { createInertiaApp } from '@inertiajs/vue3';
import { TuyauProvider } from '@adonisjs/inertia/vue';
import { renderToString } from '@vue/server-renderer';
import { createSSRApp, h } from 'vue';
import { resolvePageComponent } from '@adonisjs/inertia/helpers';
import { createI18nInstance } from '~/i18n';
export default function render(page) {
    const i18n = createI18nInstance('fr');
    const appName = 'Monarchie Républicaine';
    return createInertiaApp({
        page,
        render: renderToString,
        title: (title) => (!title || title === appName ? appName : `${title} - ${appName}`),
        resolve: (name) => {
            return resolvePageComponent(`./pages/${name}.vue`, import.meta.glob('./pages/**/*.vue', { eager: true }), Layout);
        },
        setup: ({ App, props, plugin }) => {
            return createSSRApp({
                render: () => h(TuyauProvider, { client }, { default: () => h(App, props) }),
            })
                .use(plugin)
                .use(i18n);
        },
    });
}
