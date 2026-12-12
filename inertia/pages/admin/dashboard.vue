<script setup lang="ts">
import { useForm } from '@inertiajs/vue3';
import AdminLayout from '~/layouts/admin.vue';
import { useAdminLayout } from '~/composables/use_admin_layout';
import { useI18n } from 'vue-i18n';
import { urlFor } from '~/client';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '~/components/ui/alert-dialog';
import { ShieldOff } from '@lucide/vue';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '~/components/ui/table';

type ActionStats = { action: string; calls: number; failedCalls: number; credits: number; costEur: number; failedCostEur: number; valueEur: number; marginEur: number };

const props = defineProps<{
    stats: {
        windowDays: number;
        costMultiplier: number;
        byAction: ActionStats[];
        totals: { calls: number; failedCalls: number; costEur: number; valueEur: number; marginEur: number };
        movements: Record<string, number>;
        revenue: { count: number; amountEur: number };
        topSimulations: { simulationId: string; name: string | null; username: string | null; calls: number; credits: number; costEur: number }[];
    };
}>();

const euros = (n: number) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const percent = (margin: number, value: number) => (value > 0 ? `${Math.round((margin / value) * 100)} %` : '—');
const freeTypes = ['signup_bonus', 'daily_refill', 'admin_grant'];

defineOptions({ layout: AdminLayout });
const { t } = useI18n();

const { pageTitle } = useAdminLayout();
pageTitle.value = t('admin.dashboard.title');

const form = useForm({
    gracePeriodDays: '30',
    note: '',
});

function invalidateTerms() {
    form.post(urlFor('admin.terms.invalidate'));
}
</script>

<template>
    <div class="space-y-6">
        <section class="space-y-3">
            <div>
                <h2 class="font-medium">{{ t('admin.dashboard.margin.title', { days: props.stats.windowDays }) }}</h2>
                <p class="text-xs text-muted-foreground">{{ t('admin.dashboard.margin.hint', { multiplier: props.stats.costMultiplier }) }}</p>
            </div>

            <div class="grid grid-cols-2 md:grid-cols-5 gap-3">
                <div class="rounded-lg border p-4">
                    <p class="text-xs text-muted-foreground">{{ t('admin.dashboard.margin.revenue') }}</p>
                    <p class="text-xl font-semibold tabular-nums">{{ euros(props.stats.revenue.amountEur) }}</p>
                    <p class="text-xs text-muted-foreground">{{ t('admin.dashboard.margin.sales', { n: props.stats.revenue.count }) }}</p>
                </div>
                <div class="rounded-lg border p-4">
                    <p class="text-xs text-muted-foreground">{{ t('admin.dashboard.margin.calls') }}</p>
                    <p class="text-xl font-semibold tabular-nums">{{ props.stats.totals.calls.toLocaleString('fr-FR') }}</p>
                    <p v-if="props.stats.totals.failedCalls" class="text-xs text-red-500">{{ t('admin.dashboard.margin.failed', { n: props.stats.totals.failedCalls }) }}</p>
                </div>
                <div class="rounded-lg border p-4">
                    <p class="text-xs text-muted-foreground">{{ t('admin.dashboard.margin.cost') }}</p>
                    <p class="text-xl font-semibold tabular-nums">{{ euros(props.stats.totals.costEur) }}</p>
                </div>
                <div class="rounded-lg border p-4">
                    <p class="text-xs text-muted-foreground">{{ t('admin.dashboard.margin.value') }}</p>
                    <p class="text-xl font-semibold tabular-nums">{{ euros(props.stats.totals.valueEur) }}</p>
                </div>
                <div class="rounded-lg border p-4">
                    <p class="text-xs text-muted-foreground">{{ t('admin.dashboard.margin.margin') }}</p>
                    <p class="text-xl font-semibold tabular-nums" :class="props.stats.totals.marginEur < 0 ? 'text-red-500' : 'text-emerald-600'">{{ euros(props.stats.totals.marginEur) }}</p>
                    <p class="text-xs text-muted-foreground">{{ percent(props.stats.totals.marginEur, props.stats.totals.valueEur) }}</p>
                </div>
            </div>

            <Table v-if="props.stats.byAction.length">
                <TableHeader>
                    <TableRow>
                        <TableHead>{{ t('admin.dashboard.margin.table.action') }}</TableHead>
                        <TableHead class="text-right">{{ t('admin.dashboard.margin.table.calls') }}</TableHead>
                        <TableHead class="text-right">{{ t('admin.dashboard.margin.table.avgCost') }}</TableHead>
                        <TableHead class="text-right">{{ t('admin.dashboard.margin.table.avgCredits') }}</TableHead>
                        <TableHead class="text-right">{{ t('admin.dashboard.margin.table.failedCost') }}</TableHead>
                        <TableHead class="text-right">{{ t('admin.dashboard.margin.table.margin') }}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow v-for="row in props.stats.byAction" :key="row.action">
                        <TableCell>{{ t(`admin.dashboard.margin.actions.${row.action}`) }}</TableCell>
                        <TableCell class="text-right tabular-nums">{{ row.calls }}</TableCell>
                        <TableCell class="text-right tabular-nums">{{ row.calls ? euros(row.costEur / row.calls) : '—' }}</TableCell>
                        <TableCell class="text-right tabular-nums">{{ row.calls ? Math.round(row.credits / row.calls) : '—' }}</TableCell>
                        <TableCell class="text-right tabular-nums">{{ euros(row.failedCostEur) }}</TableCell>
                        <TableCell class="text-right tabular-nums" :class="{ 'text-red-500': row.marginEur < 0 }">{{ euros(row.marginEur) }} ({{ percent(row.marginEur, row.valueEur) }})</TableCell>
                    </TableRow>
                </TableBody>
            </Table>
            <p v-else class="text-sm text-muted-foreground">{{ t('admin.dashboard.margin.empty') }}</p>

            <p class="text-xs text-muted-foreground">
                {{ t('admin.dashboard.margin.freeCredits') }}
                <span v-for="type in freeTypes" :key="type" class="ml-2">{{ t(`admin.creditTypes.${type}`) }} : {{ (props.stats.movements[type] ?? 0).toLocaleString('fr-FR') }}</span>
            </p>
        </section>

        <section v-if="props.stats.topSimulations.length" class="space-y-3">
            <h2 class="font-medium">{{ t('admin.dashboard.topSimulations.title') }}</h2>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>{{ t('admin.dashboard.topSimulations.simulation') }}</TableHead>
                        <TableHead>{{ t('admin.dashboard.topSimulations.player') }}</TableHead>
                        <TableHead class="text-right">{{ t('admin.dashboard.margin.table.calls') }}</TableHead>
                        <TableHead class="text-right">{{ t('admin.dashboard.topSimulations.credits') }}</TableHead>
                        <TableHead class="text-right">{{ t('admin.dashboard.margin.cost') }}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow v-for="sim in props.stats.topSimulations" :key="sim.simulationId">
                        <TableCell>{{ sim.name ?? '—' }}</TableCell>
                        <TableCell>{{ sim.username ?? '—' }}</TableCell>
                        <TableCell class="text-right tabular-nums">{{ sim.calls }}</TableCell>
                        <TableCell class="text-right tabular-nums">{{ sim.credits.toLocaleString('fr-FR') }}</TableCell>
                        <TableCell class="text-right tabular-nums">{{ euros(sim.costEur) }}</TableCell>
                    </TableRow>
                </TableBody>
            </Table>
        </section>

        <div class="rounded-lg border border-destructive/30 bg-destructive/5 p-4 flex items-center justify-between gap-4">
            <div class="space-y-0.5">
                <p class="text-sm font-medium">{{ t('admin.dashboard.invalidateTerms') }}</p>
                <p class="text-xs text-muted-foreground">{{ t('admin.dashboard.invalidateTermsConfirm.description') }}</p>
            </div>
            <AlertDialog>
                <AlertDialogTrigger as-child>
                    <Button variant="destructive" size="sm" class="shrink-0 gap-2">
                        <ShieldOff class="size-4" />
                        {{ t('admin.dashboard.invalidateTerms') }}
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{{ t('admin.dashboard.invalidateTermsConfirm.title') }}</AlertDialogTitle>
                        <AlertDialogDescription>{{ t('admin.dashboard.invalidateTermsConfirm.description') }}</AlertDialogDescription>
                    </AlertDialogHeader>

                    <div class="space-y-4 py-2">
                        <div class="space-y-1.5">
                            <Label for="gracePeriodDays">{{ t('admin.dashboard.invalidateTermsConfirm.gracePeriodDays') }}</Label>
                            <Input id="gracePeriodDays" v-model="form.gracePeriodDays" type="number" :error="form.errors.gracePeriodDays" />
                            <p class="text-xs text-muted-foreground">{{ t('admin.dashboard.invalidateTermsConfirm.gracePeriodDaysHint') }}</p>
                        </div>
                        <div class="space-y-1.5">
                            <Label for="invalidateNote">{{ t('admin.dashboard.invalidateTermsConfirm.note') }}</Label>
                            <Input id="invalidateNote" v-model="form.note" type="text" :placeholder="t('admin.dashboard.invalidateTermsConfirm.notePlaceholder')" :error="form.errors.note" />
                        </div>
                    </div>

                    <AlertDialogFooter>
                        <AlertDialogCancel>{{ t('admin.dashboard.invalidateTermsConfirm.cancel') }}</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" @click="invalidateTerms">
                            {{ t('admin.dashboard.invalidateTermsConfirm.confirm') }}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    </div>
</template>
