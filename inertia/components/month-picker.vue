<script setup lang="ts">
import { computed } from 'vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '~/components/ui/select';
import { Button } from '~/components/ui/button';
import { X } from '@lucide/vue';

const MONTHS_FR = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

const props = defineProps<{
    modelValue: string | null;
    min?: string;
    monthPlaceholder?: string;
    yearPlaceholder?: string;
}>();

const emit = defineEmits<{ 'update:modelValue': [string | null] }>();

const minYear = computed(() => (props.min ? parseInt(props.min.split('-')[0], 10) : new Date().getFullYear()));
const minMonth = computed(() => (props.min ? parseInt(props.min.split('-')[1], 10) : 1));
const years = computed(() => Array.from({ length: 9 }, (_, i) => minYear.value + i));

const selectedMonth = computed(() => props.modelValue?.split('-')[1] ?? undefined);
const selectedYear = computed(() => props.modelValue?.split('-')[0] ?? undefined);

const availableMonths = computed(() => {
    const year = selectedYear.value ? parseInt(selectedYear.value, 10) : null;
    const first = year === minYear.value ? minMonth.value : 1;
    return Array.from({ length: 13 - first }, (_, i) => first + i);
});

function setMonth(month: string) {
    const year = selectedYear.value ?? String(minYear.value);
    emit('update:modelValue', `${year}-${month}`);
}

function setYear(year: string) {
    let month = selectedMonth.value;
    if (parseInt(year, 10) === minYear.value && month && parseInt(month, 10) < minMonth.value) {
        month = String(minMonth.value).padStart(2, '0');
    }
    emit('update:modelValue', month ? `${year}-${month}` : null);
}

function clear() {
    emit('update:modelValue', null);
}
</script>

<template>
    <div class="flex items-center gap-1.5">
        <Select :model-value="selectedMonth" @update:model-value="(v) => setMonth(v as string)">
            <SelectTrigger class="h-8 w-28 shrink-0 text-xs">
                <SelectValue :placeholder="monthPlaceholder ?? 'Mois'" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem v-for="m in availableMonths" :key="m" :value="String(m).padStart(2, '0')">{{ MONTHS_FR[m - 1] }}</SelectItem>
            </SelectContent>
        </Select>
        <Select :model-value="selectedYear" @update:model-value="(v) => setYear(v as string)">
            <SelectTrigger class="h-8 w-24 shrink-0 text-xs">
                <SelectValue :placeholder="yearPlaceholder ?? 'Année'" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem v-for="y in years" :key="y" :value="String(y)">{{ y }}</SelectItem>
            </SelectContent>
        </Select>
        <Button v-if="modelValue" type="button" variant="ghost" size="icon" class="size-7 text-muted-foreground shrink-0" @click="clear">
            <X class="size-3.5" />
        </Button>
    </div>
</template>
