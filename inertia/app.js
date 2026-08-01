import './css/app.css';
import 'vue-sonner/style.css';
import { client } from '~/client';
import Layout from '~/layouts/default.vue';
import { createInertiaApp } from '@inertiajs/vue3';
import { TuyauProvider } from '@adonisjs/inertia/vue';
import { createSSRApp, h } from 'vue';
import { resolvePageComponent } from '@adonisjs/inertia/helpers';
import { createI18nInstance } from '~/i18n';
const appName = 'Monarchie Républicaine';
createInertiaApp({
    title: (title) => (!title || title === appName ? appName : `${title} - ${appName}`),
    resolve: (name) => {
        return resolvePageComponent(`./pages/${name}.vue`, import.meta.glob('./pages/**/*.vue'), Layout);
    },
    setup({ el, App, props, plugin }) {
        const i18n = createI18nInstance('fr');
        createSSRApp({
            render: () => h(TuyauProvider, { client }, { default: () => h(App, props) }),
        })
            .use(plugin)
            .use(i18n)
            .mount(el);
    },
    progress: {
        color: '#4B5563',
    },
});
