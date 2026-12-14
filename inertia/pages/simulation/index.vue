<script setup lang="ts">
import { ref } from 'vue';
import { Head, router } from '@inertiajs/vue3';
import { useI18n } from 'vue-i18n';
import { urlFor } from '~/client';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { Textarea } from '~/components/ui/textarea';
import { Plus, FlaskConical, Trash2, ArrowRight, Calendar } from '@lucide/vue';
import RegimeBadges from '~/components/simulation/regime-badges.vue';
import RegimePicker from '~/components/simulation/regime-picker.vue';
import { DEFAULT_REGIMES, type RegimeKey } from '#types/simulation_regimes';

const { t } = useI18n();

defineProps<{
    simulations: {
        id: string;
        name: string;
        status: 'active' | 'ended' | 'lost';
        startMonth: string;
        regimes: RegimeKey[];
        currentMonth: string;
        createdAt: string;
    }[];
}>();

const showCreate = ref(false);
const emptyForm = () => ({ name: '', startMonth: '2026-01', context: '', regimes: [...DEFAULT_REGIMES] });
const form = ref(emptyForm());

const MONTHS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

function formatMonth(m: string) {
    const [y, mo] = m.split('-');
    return `${MONTHS_FR[parseInt(mo) - 1] ?? mo} ${y}`;
}

function create() {
    if (!form.value.name.trim()) return;
    router.post(urlFor('simulator.store'), form.value, {
        onSuccess: () => {
            showCreate.value = false;
            form.value = emptyForm();
        },
    });
}

function destroy(id: string) {
    if (!confirm(t('simulator.deleteConfirm'))) return;
    router.delete(urlFor('simulator.destroy', { id }));
}

const STATUS_COLORS = {
    active: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
    ended: 'bg-muted text-muted-foreground border-border',
    lost: 'bg-red-500/10 text-red-600 border-red-500/20',
};
</script>

<template>
    <Head :title="$t('simulator.pageTitle')" />
    <div class="min-h-screen pt-32 pb-24 px-[8%]">
        <div class="max-w-3xl mx-auto space-y-6">
            <div class="flex items-center justify-between">
                <p class="text-sm text-muted-foreground">{{ $t('simulator.description') }}</p>
                <Button size="sm" @click="showCreate = !showCreate">
                    <Plus class="size-4 mr-1.5" />
                    {{ $t('simulator.new') }}
                </Button>
            </div>

            <div v-if="showCreate" class="rounded-lg border bg-card p-5 space-y-4">
                <h3 class="font-medium text-sm">{{ $t('simulator.create.title') }}</h3>
                <div class="grid grid-cols-2 gap-4">
                    <div class="space-y-1.5">
                        <label class="text-xs font-medium text-muted-foreground">{{ $t('simulator.create.name') }}</label>
                        <Input v-model="form.name" :placeholder="$t('simulator.create.namePlaceholder')" @keydown.enter="create" />
                    </div>
                    <div class="space-y-1.5">
                        <label class="text-xs font-medium text-muted-foreground">{{ $t('simulator.create.startMonth') }}</label>
                        <Input v-model="form.startMonth" placeholder="2026-01" />
                    </div>
                </div>
                <div class="space-y-1.5">
                    <label class="text-xs font-medium text-muted-foreground">{{ $t('simulator.create.context') }}</label>
                    <Textarea v-model="form.context" :placeholder="$t('simulator.create.contextPlaceholder')" rows="2" maxlength="1000" />
                    <p class="text-xs text-muted-foreground text-right">{{ form.context.length }}/1000</p>
                </div>
                <div class="space-y-1.5">
                    <label class="text-xs font-medium text-muted-foreground">{{ $t('simulator.create.regimes') }}</label>
                    <RegimePicker v-model="form.regimes" />
                </div>
                <div class="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" @click="showCreate = false">{{ $t('simulator.create.cancel') }}</Button>
                    <Button size="sm" @click="create">{{ $t('simulator.create.submit') }}</Button>
                </div>
            </div>

            <div v-if="simulations.length === 0" class="rounded-lg border border-dashed p-12 text-center space-y-3">
                <FlaskConical class="size-8 text-muted-foreground/40 mx-auto" />
                <p class="text-sm text-muted-foreground">{{ $t('simulator.empty') }}</p>
            </div>

            <div v-else class="grid gap-3">
                <div v-for="sim in simulations" :key="sim.id" class="rounded-lg border bg-card p-4 flex items-center gap-4 hover:bg-accent/30 transition-colors">
                    <FlaskConical class="size-5 text-muted-foreground shrink-0" />
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2 mb-0.5">
                            <span class="font-medium text-sm truncate">{{ sim.name }}</span>
                            <span :class="`text-xs px-1.5 py-0.5 rounded border font-medium ${STATUS_COLORS[sim.status]}`">
                                {{ $t(`simulator.status.${sim.status}`) }}
                            </span>
                        </div>
                        <div class="flex items-center gap-3 text-xs text-muted-foreground">
                            <span class="flex items-center gap-1">
                                <Calendar class="size-3" />
                                {{ $t('simulator.startedIn') }} {{ formatMonth(sim.startMonth) }}
                            </span>
                            <span>→ {{ $t('simulator.currentMonth') }} : {{ formatMonth(sim.currentMonth) }}</span>
                        </div>
                        <RegimeBadges :regimes="sim.regimes" class="mt-1.5" />
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                        <Button variant="ghost" size="icon" class="size-8 text-muted-foreground hover:text-destructive" @click.stop="destroy(sim.id)">
                            <Trash2 class="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" class="size-8" as="a" :href="urlFor('simulator.show', { id: sim.id })">
                            <ArrowRight class="size-4" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>
