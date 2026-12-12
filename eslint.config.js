import { configApp } from '@adonisjs/eslint-config';

export default configApp(
    {
        // Composants shadcn-vue générés par la CLI : on ne les retouche pas à la main.
        ignores: ['inertia/components/ui/**'],
    },
    {
        rules: {
            semi: ['error', 'always'],
        },
    }
);
