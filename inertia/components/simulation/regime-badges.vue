<script setup lang="ts">
import { Landmark } from '@lucide/vue';
import type { RegimeKey } from '#types/simulation_regimes';

/** Régime d'un mois : 1 à 3 régimes combinés, le dominant en premier. */
defineProps<{ regimes: RegimeKey[] }>();
</script>

<template>
    <span class="inline-flex flex-wrap items-center gap-1">
        <span
            v-for="(regime, index) in regimes"
            :key="regime"
            class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs"
            :class="index === 0 ? 'text-foreground font-medium' : 'text-muted-foreground border-dashed'"
            :title="`${index === 0 ? $t('simulator.regimeDominant') : $t('simulator.regimeComponent')} : ${$t(`simulator.regimes.${regime}.description`)}`"
        >
            <Landmark v-if="index === 0" class="size-3" aria-hidden="true" />
            <span v-else aria-hidden="true">+</span>
            {{ $t(`simulator.regimes.${regime}.name`) }}
        </span>
    </span>
</template>
