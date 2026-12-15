<script setup lang="ts">
import { Head, usePage } from '@inertiajs/vue3';
import { Link } from '@adonisjs/inertia/vue';
import { useI18n } from 'vue-i18n';
import type { Data } from '@generated/data';
import { Button } from '~/components/ui/button';
import { REGIME_KEYS } from '#types/simulation_regimes';
import { ArrowRight, Bot, CalendarClock, Coins, Gauge, Gift, Hourglass, Landmark, Layers, Megaphone, RefreshCw, Scale, ShieldAlert, Siren, TrendingDown, TrendingUp, Wrench } from '@lucide/vue';

const props = defineProps<{ signupBonus: number; dailyRefillFloor: number }>();

const page = usePage<Data.SharedProps>();
const { t } = useI18n();

/** Aperçu figé d'un mois de partie : ce n'est pas une vraie simulation. */
const PREVIEW_INDICATORS = [
    { key: 'popularity', value: '31 %', delta: '−3', good: false },
    { key: 'parliament', value: '44 %', delta: '−2', good: false },
    { key: 'growth', value: '+0,8 %', delta: '+0,2', good: true },
    { key: 'unemployment', value: '7,1 %', delta: '−0,2', good: true },
    { key: 'deficit', value: '5,4 %', delta: '−0,3', good: true },
    { key: 'tension', value: '58/100', delta: '+9', good: false },
] as const;

const STEPS = [
    { key: 'announce', icon: Megaphone },
    { key: 'react', icon: CalendarClock },
    { key: 'advisor', icon: Bot },
    { key: 'crises', icon: Siren },
] as const;

const FEATURES = [
    { key: 'indicators', icon: Gauge },
    { key: 'preparation', icon: Wrench },
    { key: 'resistance', icon: ShieldAlert },
    { key: 'impartial', icon: Scale },
    { key: 'memory', icon: Layers },
    { key: 'wear', icon: Hourglass },
] as const;
</script>

<template>
    <Head :title="t('landing.metaTitle')">
        <meta name="description" :content="t('landing.metaDescription')" />
    </Head>

    <div class="relative">
        <!-- Halo décoratif -->
        <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-x-0 top-0 h-[720px] bg-[radial-gradient(ellipse_at_top,rgba(217,119,6,0.14),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.12),transparent_60%)]"
        />

        <!-- Hero -->
        <section class="relative px-6 md:px-[8%] pt-32 pb-20 lg:pt-40 lg:pb-28">
            <div class="mx-auto max-w-6xl grid gap-14 lg:grid-cols-[1.05fr_1fr] lg:items-center">
                <div class="space-y-7 landing-fade">
                    <p class="text-[11px] tracking-[0.3em] uppercase text-amber-700 dark:text-amber-400">{{ t('landing.hero.eyebrow') }}</p>
                    <h1 class="font-serif text-5xl md:text-6xl font-light leading-[1.05] text-slate-900 dark:text-slate-50">
                        {{ t('landing.hero.title') }}
                        <span class="block italic text-amber-700 dark:text-amber-400">{{ t('landing.hero.titleAccent') }}</span>
                    </h1>
                    <p class="text-base md:text-lg leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">{{ t('landing.hero.lead') }}</p>

                    <div class="flex flex-wrap items-center gap-3">
                        <template v-if="page.props.user">
                            <Button as-child size="lg" class="gap-2">
                                <Link route="simulator.index">
                                    {{ t('landing.cta.resume') }}
                                    <ArrowRight class="size-4" aria-hidden="true" />
                                </Link>
                            </Button>
                        </template>
                        <template v-else>
                            <Button as-child size="lg" class="gap-2">
                                <Link route="register">
                                    {{ t('landing.cta.start') }}
                                    <ArrowRight class="size-4" aria-hidden="true" />
                                </Link>
                            </Button>
                            <Button as-child size="lg" variant="ghost">
                                <Link route="login">{{ t('landing.cta.login') }}</Link>
                            </Button>
                        </template>
                    </div>
                    <p v-if="!page.props.user" class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <Gift class="size-3.5 text-amber-600" aria-hidden="true" />
                        {{ t('landing.hero.bonus', { n: props.signupBonus }) }}
                    </p>
                </div>

                <!-- Aperçu d'un mois de partie -->
                <figure class="landing-fade [animation-delay:150ms] relative">
                    <div aria-hidden="true" class="absolute -inset-4 rounded-3xl bg-linear-to-br from-amber-200/40 via-transparent to-sky-200/30 dark:from-amber-500/10 dark:to-sky-500/10 blur-2xl" />
                    <div class="relative rounded-2xl border bg-card/95 shadow-xl shadow-slate-900/5 p-5 space-y-4 backdrop-blur">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-center gap-2">
                                <span class="font-semibold">{{ t('landing.preview.month') }}</span>
                                <span class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium">
                                    <Landmark class="size-3" aria-hidden="true" />
                                    {{ t('simulator.regimes.representative_democracy.name') }}
                                </span>
                            </div>
                            <span class="text-xs text-muted-foreground">{{ t('landing.preview.next') }}</span>
                        </div>

                        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            <div v-for="indicator in PREVIEW_INDICATORS" :key="indicator.key" class="rounded-lg border bg-background/60 p-2.5 space-y-0.5">
                                <p class="text-[11px] text-muted-foreground font-medium">{{ t(`landing.preview.indicators.${indicator.key}`) }}</p>
                                <p class="text-lg font-bold tabular-nums">{{ indicator.value }}</p>
                                <p class="flex items-center gap-1 text-[11px] tabular-nums" :class="indicator.good ? 'text-emerald-600' : 'text-red-500'">
                                    <TrendingUp v-if="indicator.delta.startsWith('+')" class="size-3" aria-hidden="true" />
                                    <TrendingDown v-else class="size-3" aria-hidden="true" />
                                    {{ indicator.delta }}
                                </p>
                            </div>
                        </div>

                        <div class="rounded-lg border p-3 space-y-1.5">
                            <p class="text-xs font-medium">{{ t('landing.preview.measureTitle') }}</p>
                            <p class="text-sm">{{ t('landing.preview.measure') }}</p>
                            <div class="flex flex-wrap items-center gap-1.5">
                                <span class="text-xs px-1.5 py-0.5 rounded border font-medium bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-900">
                                    {{ t('simulator.measureOutcomes.watered_down') }}
                                </span>
                                <span class="text-xs text-muted-foreground">{{ t('simulator.preparation.label', { level: t('simulator.preparation.fragile') }) }}</span>
                            </div>
                            <p class="text-xs text-muted-foreground leading-relaxed">{{ t('landing.preview.verdict') }}</p>
                        </div>

                        <blockquote class="border-l-2 border-amber-500/60 pl-3 text-sm italic text-muted-foreground leading-relaxed">{{ t('landing.preview.chronicle') }}</blockquote>
                    </div>
                    <figcaption class="mt-3 text-center text-[11px] text-slate-500 dark:text-slate-400">{{ t('landing.preview.caption') }}</figcaption>
                </figure>
            </div>
        </section>

        <!-- Comment ça marche -->
        <section class="px-6 md:px-[8%] py-20 border-t border-amber-400/10">
            <div class="mx-auto max-w-6xl space-y-12">
                <div class="max-w-2xl space-y-3">
                    <p class="text-[11px] tracking-[0.3em] uppercase text-amber-700 dark:text-amber-400">{{ t('landing.steps.eyebrow') }}</p>
                    <h2 class="font-serif text-4xl font-light">{{ t('landing.steps.title') }}</h2>
                </div>
                <ol class="grid gap-6 md:grid-cols-2 lg:grid-cols-4 list-none">
                    <li v-for="(step, index) in STEPS" :key="step.key" class="relative rounded-xl border bg-card p-5 space-y-3">
                        <div class="flex items-center justify-between">
                            <span class="flex size-10 items-center justify-center rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                <component :is="step.icon" class="size-5" aria-hidden="true" />
                            </span>
                            <span class="font-serif text-3xl font-light text-slate-300 dark:text-slate-700">{{ index + 1 }}</span>
                        </div>
                        <h3 class="font-medium">{{ t(`landing.steps.${step.key}.title`) }}</h3>
                        <p class="text-sm text-muted-foreground leading-relaxed">{{ t(`landing.steps.${step.key}.text`) }}</p>
                    </li>
                </ol>
            </div>
        </section>

        <!-- Fonctionnalités -->
        <section class="px-6 md:px-[8%] py-20 bg-slate-50/70 dark:bg-slate-900/40 border-y border-amber-400/10">
            <div class="mx-auto max-w-6xl space-y-12">
                <div class="max-w-2xl space-y-3">
                    <p class="text-[11px] tracking-[0.3em] uppercase text-amber-700 dark:text-amber-400">{{ t('landing.features.eyebrow') }}</p>
                    <h2 class="font-serif text-4xl font-light">{{ t('landing.features.title') }}</h2>
                    <p class="text-muted-foreground leading-relaxed">{{ t('landing.features.lead') }}</p>
                </div>
                <div class="grid gap-x-10 gap-y-9 md:grid-cols-2 lg:grid-cols-3">
                    <div v-for="feature in FEATURES" :key="feature.key" class="flex gap-4">
                        <component :is="feature.icon" class="size-5 mt-0.5 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                        <div class="space-y-1.5">
                            <h3 class="font-medium">{{ t(`landing.features.${feature.key}.title`) }}</h3>
                            <p class="text-sm text-muted-foreground leading-relaxed">{{ t(`landing.features.${feature.key}.text`) }}</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- Régimes -->
        <section class="px-6 md:px-[8%] py-20">
            <div class="mx-auto max-w-4xl text-center space-y-8">
                <div class="space-y-3">
                    <p class="text-[11px] tracking-[0.3em] uppercase text-amber-700 dark:text-amber-400">{{ t('landing.regimes.eyebrow') }}</p>
                    <h2 class="font-serif text-4xl font-light">{{ t('landing.regimes.title') }}</h2>
                    <p class="text-muted-foreground leading-relaxed max-w-2xl mx-auto">{{ t('landing.regimes.text') }}</p>
                </div>
                <ul class="flex flex-wrap justify-center gap-2 list-none">
                    <li
                        v-for="(regime, index) in REGIME_KEYS"
                        :key="regime"
                        class="rounded-full border px-3 py-1 text-sm"
                        :class="index === 0 ? 'border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200 font-medium' : 'text-slate-600 dark:text-slate-300'"
                    >
                        {{ t(`simulator.regimes.${regime}.name`) }}
                    </li>
                </ul>
                <p class="text-xs text-slate-500 dark:text-slate-400">{{ t('landing.regimes.note') }}</p>
            </div>
        </section>

        <!-- Crédits -->
        <section class="px-6 md:px-[8%] py-20 border-t border-amber-400/10">
            <div class="mx-auto max-w-5xl space-y-10">
                <div class="text-center space-y-3">
                    <p class="text-[11px] tracking-[0.3em] uppercase text-amber-700 dark:text-amber-400">{{ t('landing.pricing.eyebrow') }}</p>
                    <h2 class="font-serif text-4xl font-light">{{ t('landing.pricing.title') }}</h2>
                </div>
                <div class="grid gap-4 md:grid-cols-3">
                    <div class="rounded-xl border bg-card p-6 space-y-2">
                        <Gift class="size-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                        <h3 class="font-medium">{{ t('landing.pricing.bonus.title', { n: props.signupBonus }) }}</h3>
                        <p class="text-sm text-muted-foreground leading-relaxed">{{ t('landing.pricing.bonus.text') }}</p>
                    </div>
                    <div class="rounded-xl border bg-card p-6 space-y-2">
                        <RefreshCw class="size-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                        <h3 class="font-medium">{{ t('landing.pricing.daily.title') }}</h3>
                        <p class="text-sm text-muted-foreground leading-relaxed">{{ t('landing.pricing.daily.text', { n: props.dailyRefillFloor }) }}</p>
                    </div>
                    <div class="rounded-xl border bg-card p-6 space-y-2">
                        <Coins class="size-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                        <h3 class="font-medium">{{ t('landing.pricing.packs.title') }}</h3>
                        <p class="text-sm text-muted-foreground leading-relaxed">{{ t('landing.pricing.packs.text') }}</p>
                    </div>
                </div>
            </div>
        </section>

        <!-- Appel final -->
        <section class="px-6 md:px-[8%] pb-24">
            <div class="mx-auto max-w-4xl rounded-2xl border bg-linear-to-br from-amber-50 to-white dark:from-amber-950/40 dark:to-slate-950 px-8 py-14 text-center space-y-6">
                <img :src="'/icons/android-chrome-192x192.png'" alt="" class="size-14 mx-auto" loading="lazy" />
                <h2 class="font-serif text-4xl font-light">{{ t('landing.final.title') }}</h2>
                <p class="text-muted-foreground max-w-xl mx-auto leading-relaxed">{{ t('landing.final.text') }}</p>
                <Button as-child size="lg" class="gap-2">
                    <Link :route="page.props.user ? 'simulator.index' : 'register'">
                        {{ page.props.user ? t('landing.cta.resume') : t('landing.cta.start') }}
                        <ArrowRight class="size-4" aria-hidden="true" />
                    </Link>
                </Button>
            </div>
        </section>
    </div>
</template>

<style scoped>
.landing-fade {
    animation: fadeUp 0.8s ease both;
}
@media (prefers-reduced-motion: reduce) {
    .landing-fade {
        animation: none;
    }
}
</style>
