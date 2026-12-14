<script setup lang="ts">
import { computed } from 'vue';
import { Check } from '@lucide/vue';
import { MAX_COMBINED_REGIMES, REGIME_KEYS, type RegimeKey } from '#types/simulation_regimes';

/** Choix d'un régime de 1 à 3 composantes : l'ordre des clics donne l'ordre, la première choisie est dominante. */
const model = defineModel<RegimeKey[]>({ required: true });

const full = computed(() => model.value.length >= MAX_COMBINED_REGIMES);

function toggle(regime: RegimeKey) {
    if (model.value.includes(regime)) {
        // On garde toujours au moins un régime.
        if (model.value.length > 1) model.value = model.value.filter((r) => r !== regime);
    } else if (!full.value) {
        model.value = [...model.value, regime];
    }
}

function makeDominant(regime: RegimeKey) {
    model.value = [regime, ...model.value.filter((r) => r !== regime)];
}
</script>

<template>
    <div class="space-y-2">
        <div class="grid sm:grid-cols-2 gap-2">
            <div
                v-for="regime in REGIME_KEYS"
                :key="regime"
                role="checkbox"
                tabindex="0"
                :aria-checked="model.includes(regime)"
                :aria-disabled="!model.includes(regime) && full"
                class="flex items-start gap-2.5 rounded-md border p-2.5 text-left transition-colors cursor-pointer"
                :class="[model.includes(regime) ? 'border-primary bg-primary/5' : 'hover:bg-accent', !model.includes(regime) && full ? 'opacity-50 cursor-not-allowed' : '']"
                @click="toggle(regime)"
                @keydown.enter.prevent="toggle(regime)"
                @keydown.space.prevent="toggle(regime)"
            >
                <span class="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border" :class="model.includes(regime) ? 'bg-primary border-primary text-primary-foreground' : ''">
                    <Check v-if="model.includes(regime)" class="size-3" aria-hidden="true" />
                </span>
                <span class="min-w-0 flex-1 space-y-0.5">
                    <span class="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                        {{ $t(`simulator.regimes.${regime}.name`) }}
                        <span v-if="model[0] === regime && model.length > 1" class="rounded bg-primary px-1.5 py-px text-[10px] font-medium text-primary-foreground">
                            {{ $t('simulator.regimeDominant') }}
                        </span>
                        <button
                            v-else-if="model.includes(regime)"
                            type="button"
                            class="rounded border px-1.5 py-px text-[10px] text-muted-foreground hover:bg-accent"
                            @click.stop="makeDominant(regime)"
                        >
                            {{ $t('simulator.create.makeDominant') }}
                        </button>
                    </span>
                    <span class="block text-xs text-muted-foreground">{{ $t(`simulator.regimes.${regime}.description`) }}</span>
                </span>
            </div>
        </div>
        <p class="text-xs text-muted-foreground">{{ $t('simulator.create.regimesHelp', { max: MAX_COMBINED_REGIMES }) }}</p>
    </div>
</template>
