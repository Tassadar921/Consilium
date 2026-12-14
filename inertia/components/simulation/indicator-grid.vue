<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { client } from '~/client';
import { Button } from '~/components/ui/button';
import { Checkbox } from '~/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '~/components/ui/dialog';
import { TrendingUp, TrendingDown, Minus, SlidersHorizontal } from '@lucide/vue';
import { INDICATOR_CATEGORIES, INDICATOR_DEFINITIONS, DEFAULT_VISIBLE_INDICATORS, type IndicatorDefinition, type IndicatorKey, type SimulationIndicators } from '#types/simulation_indicators';
import type { RegimeKey } from '#types/simulation_regimes';

const props = defineProps<{
    /** Valeurs du mois affiché ; un indicateur absent (tour joué avant son ajout) s'affiche « — ». */
    values: Partial<SimulationIndicators>;
    /** Valeurs du mois précédent, pour la variation ; null au premier mois. */
    previous: Partial<SimulationIndicators> | null;
    visibleKeys: IndicatorKey[];
    /** Régime du mois affiché (dominant en premier) : certains indicateurs changent de sens avec lui. */
    regimes: RegimeKey[];
}>();

const { t } = useI18n();

const visible = ref<IndicatorKey[]>([...props.visibleKeys]);
const pickerOpen = ref(false);

const definitions = INDICATOR_DEFINITIONS as readonly IndicatorDefinition[];
const shown = computed(() => definitions.filter((definition) => visible.value.includes(definition.key as IndicatorKey)));
const hiddenCount = computed(() => definitions.length - shown.value.length);
const byCategory = computed(() =>
    INDICATOR_CATEGORIES.map((category) => ({ category, items: definitions.filter((definition) => definition.category === category) })).filter((group) => group.items.length)
);

const labelOf = (definition: IndicatorDefinition) =>
    definition.regimeDependent ? t(`simulator.regimes.${props.regimes[0] ?? 'representative_democracy'}.powerBase`) : t(`simulator.indicators.${definition.key}`);

const number = (value: number, digits: number) => value.toLocaleString('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

function format(definition: IndicatorDefinition, value: number | undefined): string {
    if (value == null || !Number.isFinite(value)) return '—';
    switch (definition.format) {
        case 'percent':
            return `${number(value, 1)} %`;
        case 'percentInt':
            return `${number(value, 0)} %`;
        case 'signedPercent':
            return `${value > 0 ? '+' : ''}${number(value, 1)} %`;
        case 'score':
            return `${number(value, 0)}/100`;
        case 'index':
            return number(value, 1);
        case 'billions':
            return `${value > 0 ? '+' : ''}${number(value, 1)} Md€`;
        case 'basisPoints':
            return `${number(value, 0)} pb`;
        case 'thousands':
            return `${number(value, 1)} k`;
        case 'megatons':
            return `${number(value, 0)} Mt`;
        case 'ratio':
            return number(value, 2);
    }
}

function delta(key: string): number | null {
    const current = props.values[key as IndicatorKey];
    const before = props.previous?.[key as IndicatorKey];
    if (current == null || before == null) return null;
    const diff = current - before;
    return Number.isFinite(diff) ? diff : null;
}

function deltaClass(definition: IndicatorDefinition, diff: number | null): string {
    if (diff === null || Math.abs(diff) < 0.01 || definition.direction === 'neutral') return 'text-muted-foreground';
    const favourable = definition.direction === 'up' ? diff > 0 : diff < 0;
    return favourable ? 'text-emerald-600' : 'text-red-500';
}

const deltaDigits = (definition: IndicatorDefinition) => (definition.format === 'ratio' ? 2 : 1);

let saveTimer: ReturnType<typeof setTimeout> | undefined;
function persist(keys: IndicatorKey[] | null) {
    clearTimeout(saveTimer);
    // Regroupe les clics rapprochés en un seul enregistrement.
    saveTimer = setTimeout(async () => {
        const [, error] = await client.request('simulator.visibleIndicators', { body: { keys } }).safe();
        if (error) toast.error(t('simulator.indicatorPicker.saveError'));
    }, 500);
}

function setVisible(keys: IndicatorKey[], storeAsDefault = false) {
    // Conserve l'ordre de référence, quel que soit l'ordre des clics.
    visible.value = definitions.map((definition) => definition.key as IndicatorKey).filter((key) => keys.includes(key));
    persist(storeAsDefault ? null : visible.value);
}

function toggle(key: IndicatorKey, checked: boolean) {
    setVisible(checked ? [...visible.value, key] : visible.value.filter((k) => k !== key));
}
</script>

<template>
    <div class="space-y-2">
        <div v-if="shown.length" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div v-for="definition in shown" :key="definition.key" class="rounded-lg border bg-card p-3 space-y-1">
                <p class="text-xs text-muted-foreground font-medium">{{ labelOf(definition) }}</p>
                <p class="text-xl font-bold tabular-nums">{{ format(definition, values[definition.key as IndicatorKey]) }}</p>
                <div class="flex items-center gap-1 text-xs">
                    <template v-if="delta(definition.key) !== null">
                        <TrendingUp v-if="(delta(definition.key) ?? 0) > 0.005" class="size-3" :class="deltaClass(definition, delta(definition.key))" />
                        <TrendingDown v-else-if="(delta(definition.key) ?? 0) < -0.005" class="size-3" :class="deltaClass(definition, delta(definition.key))" />
                        <Minus v-else class="size-3 text-muted-foreground" />
                        <span class="tabular-nums" :class="deltaClass(definition, delta(definition.key))">
                            {{ (delta(definition.key) ?? 0) > 0 ? '+' : '' }}{{ number(delta(definition.key) ?? 0, deltaDigits(definition)) }}
                        </span>
                    </template>
                </div>
            </div>
        </div>
        <p v-else class="text-sm text-muted-foreground">{{ $t('simulator.indicatorPicker.noneShown') }}</p>

        <div class="flex justify-end">
            <Button variant="ghost" size="sm" class="gap-1.5 text-muted-foreground" @click="pickerOpen = true">
                <SlidersHorizontal class="size-4" aria-hidden="true" />
                {{ hiddenCount ? $t('simulator.indicatorPicker.openWithHidden', { n: hiddenCount }, hiddenCount) : $t('simulator.indicatorPicker.open') }}
            </Button>
        </div>

        <Dialog v-model:open="pickerOpen">
            <DialogContent class="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{{ $t('simulator.indicatorPicker.title') }}</DialogTitle>
                    <DialogDescription>{{ $t('simulator.indicatorPicker.description', { shown: shown.length, total: definitions.length }) }}</DialogDescription>
                </DialogHeader>

                <div class="max-h-[60vh] overflow-y-auto pr-1 space-y-5">
                    <section v-for="group in byCategory" :key="group.category" class="space-y-2">
                        <h3 class="text-xs font-medium uppercase tracking-wide text-muted-foreground">{{ $t(`simulator.indicatorCategories.${group.category}`) }}</h3>
                        <div class="grid sm:grid-cols-2 gap-x-6 gap-y-2">
                            <label v-for="definition in group.items" :key="definition.key" class="flex items-center justify-between gap-3 cursor-pointer rounded-md px-2 py-1.5 hover:bg-accent">
                                <span class="flex items-center gap-2.5">
                                    <Checkbox :model-value="visible.includes(definition.key as IndicatorKey)" @update:model-value="(checked) => toggle(definition.key as IndicatorKey, !!checked)" />
                                    <span class="text-sm">{{ labelOf(definition) }}</span>
                                </span>
                                <span class="text-xs text-muted-foreground tabular-nums">{{ format(definition, values[definition.key as IndicatorKey]) }}</span>
                            </label>
                        </div>
                    </section>
                </div>

                <DialogFooter class="flex-row flex-wrap gap-2 sm:justify-between">
                    <div class="flex gap-2">
                        <Button variant="outline" size="sm" @click="setVisible(DEFAULT_VISIBLE_INDICATORS, true)">{{ $t('simulator.indicatorPicker.reset') }}</Button>
                        <Button variant="outline" size="sm" @click="setVisible(definitions.map((d) => d.key as IndicatorKey))">{{ $t('simulator.indicatorPicker.showAll') }}</Button>
                        <Button variant="outline" size="sm" @click="setVisible([])">{{ $t('simulator.indicatorPicker.hideAll') }}</Button>
                    </div>
                    <Button size="sm" @click="pickerOpen = false">{{ $t('simulator.indicatorPicker.close') }}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    </div>
</template>
