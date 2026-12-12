<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { Link } from '@adonisjs/inertia/vue';
import { Button } from '~/components/ui/button';
import { CheckCircle2, Clock, AlertCircle } from '@lucide/vue';

defineProps<{
    status: string;
    credits: number;
    isGift: boolean;
    balance: number;
}>();
</script>

<template>
    <Head :title="$t('credits.success.title')">
        <meta name="robots" content="noindex" />
    </Head>
    <div class="min-h-screen pt-32 pb-24 px-[8%]">
        <div class="max-w-lg mx-auto space-y-6 text-center">
            <template v-if="status === 'paid'">
                <CheckCircle2 class="size-12 mx-auto text-green-600" aria-hidden="true" />
                <h1 class="font-serif text-3xl font-light text-slate-800 dark:text-slate-100">{{ $t('credits.success.title') }}</h1>
                <p>{{ $t(isGift ? 'credits.success.paidGift' : 'credits.success.paid', { n: credits.toLocaleString('fr-FR') }) }}</p>
            </template>
            <template v-else-if="status === 'pending'">
                <Clock class="size-12 mx-auto text-amber-600" aria-hidden="true" />
                <h1 class="font-serif text-3xl font-light text-slate-800 dark:text-slate-100">{{ $t('credits.success.title') }}</h1>
                <p>{{ $t('credits.success.pending') }}</p>
            </template>
            <template v-else>
                <AlertCircle class="size-12 mx-auto text-red-500" aria-hidden="true" />
                <p>{{ $t('credits.success.reversed') }}</p>
            </template>

            <p class="text-sm text-muted-foreground tabular-nums">{{ $t('credits.success.balance', { n: balance.toLocaleString('fr-FR') }) }}</p>

            <div class="flex flex-col sm:flex-row gap-3 justify-center">
                <Button as-child>
                    <Link route="simulator.index">{{ $t('credits.success.play') }}</Link>
                </Button>
                <Button as-child variant="outline">
                    <Link route="credits.index">{{ $t('credits.success.buyMore') }}</Link>
                </Button>
            </div>
        </div>
    </div>
</template>
