<script setup lang="ts">
import type { MeasureOutcome, PreparationLevel } from '#types/measure_outcomes';

defineProps<{ outcome: MeasureOutcome; summary: string | null; preparation: PreparationLevel | null; preparationReason: string | null }>();

const COLORS: Record<MeasureOutcome, string> = {
    applied: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900',
    watered_down: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-900',
    delayed: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950 dark:text-sky-300 dark:border-sky-900',
    blocked: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-900',
    backfired: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950 dark:text-fuchsia-300 dark:border-fuchsia-900',
};
</script>

<template>
    <div class="space-y-1">
        <div class="flex flex-wrap items-center gap-1.5">
            <span class="inline-block text-xs px-1.5 py-0.5 rounded border font-medium" :class="COLORS[outcome]">{{ $t(`simulator.measureOutcomes.${outcome}`) }}</span>
            <span v-if="preparation" class="text-xs text-muted-foreground">{{ $t('simulator.preparation.label', { level: $t(`simulator.preparation.${preparation}`) }) }}</span>
        </div>
        <p v-if="summary" class="text-xs text-muted-foreground leading-relaxed">{{ summary }}</p>
        <p v-if="preparationReason" class="text-xs text-muted-foreground/80 leading-relaxed italic">{{ preparationReason }}</p>
    </div>
</template>
