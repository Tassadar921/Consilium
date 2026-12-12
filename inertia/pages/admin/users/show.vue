<script setup lang="ts">
import AdminLayout from '~/layouts/admin.vue';
import { useAdminLayout } from '~/composables/use_admin_layout';
import { useI18n } from 'vue-i18n';
import { ref } from 'vue';
import { router } from '@inertiajs/vue3';
import { urlFor } from '~/client';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import { Checkbox } from '~/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '~/components/ui/select';
import { Link } from '@adonisjs/inertia/vue';
import { Mail, ArrowLeft, Download, Coins } from '@lucide/vue';
import { useForm } from '@inertiajs/vue3';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '~/components/ui/table';
import type { Data } from '@generated/data';

defineOptions({ layout: AdminLayout });

const { t } = useI18n();
const { pageTitle } = useAdminLayout();

const props = defineProps<{
    member: Data.User;
    credits: {
        balance: number;
        usage: { calls: number; credits: number; costEur: number };
        transactions: { id: string; date: string; type: string; amount: number; balanceAfter: number; description: string | null }[];
    };
}>();

const creditForm = useForm({ amount: '', reason: '' });

function adjustCredits() {
    creditForm
        .transform((data) => ({ amount: Number(data.amount), reason: data.reason }))
        .post(urlFor('admin.users.adjustCredits', { id: props.member.id }), {
            preserveScroll: true,
            onSuccess: () => creditForm.reset(),
        });
}

const euros = (n: number) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 4 });

pageTitle.value = `${t('admin.users.show.title')} - ${props.member.username}`;

const username = ref(props.member.username);
const role = ref(props.member.role);
const enabled = ref(props.member.enabled);
const isSubmitting = ref(false);

function submit() {
    isSubmitting.value = true;
    router.put(
        urlFor('admin.users.update', { id: props.member.id }),
        { username: username.value, role: role.value, enabled: enabled.value },
        {
            onFinish: () => {
                isSubmitting.value = false;
            },
        }
    );
}
</script>

<template>
    <div class="space-y-4">
        <div class="flex items-center justify-between">
            <Button variant="outline" class="gap-2" as-child>
                <Link :href="urlFor('admin.users.index')">
                    <ArrowLeft class="size-4" />
                    {{ $t('admin.users.show.back') }}
                </Link>
            </Button>
            <div class="flex items-center gap-4">
                <a :href="urlFor('admin.users.export', { id: props.member.id })">
                    <Button variant="outline" size="sm" class="gap-2">
                        <Download class="size-4" />
                        {{ $t('admin.users.show.export') }}
                    </Button>
                </a>
                <Button variant="outline" size="sm" class="gap-2" disabled>
                    <Mail class="size-4" />
                    {{ $t('admin.users.show.resetPassword') }}
                </Button>
                <Button :loading="isSubmitting" :disabled="isSubmitting" @click="submit">
                    {{ $t('admin.users.show.save') }}
                </Button>
            </div>
        </div>

        <div class="rounded-md border p-5 space-y-4">
            <div class="space-y-1">
                <Label for="username">{{ $t('admin.users.show.fields.username') }}</Label>
                <Input id="username" v-model="username" type="text" maxlength="50" />
                <p class="text-xs text-muted-foreground text-right">{{ username.length }}/50</p>
            </div>

            <div class="space-y-1">
                <Label for="email">{{ $t('admin.users.show.fields.email') }}</Label>
                <Input id="email" :model-value="member.email" type="email" :readonly="true" />
            </div>

            <div class="space-y-1">
                <Label>{{ $t('admin.users.show.fields.role') }}</Label>
                <Select v-model="role">
                    <SelectTrigger>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="admin">{{ $t('admin.users.show.fields.roles.admin') }}</SelectItem>
                        <SelectItem value="user">{{ $t('admin.users.show.fields.roles.user') }}</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <div class="flex items-center gap-2">
                <Checkbox id="enabled" :model-value="enabled" @update:model-value="(v) => (enabled = !!v)" />
                <Label for="enabled" class="cursor-pointer">{{ $t('admin.users.show.fields.enabled') }}</Label>
            </div>

            <div class="flex items-center gap-2 opacity-60">
                <Checkbox id="terms" :model-value="!!member.acceptedTermsAt" disabled />
                <Label for="terms">{{ $t('admin.users.show.fields.acceptedTerms') }}</Label>
                <span v-if="member.acceptedTermsAt" class="text-xs text-muted-foreground">
                    {{ new Date(member.acceptedTermsAt).toLocaleDateString('fr', { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric' }) }}
                </span>
            </div>
        </div>

        <div class="rounded-md border p-5 space-y-4">
            <div class="flex items-center justify-between gap-4">
                <h2 class="font-medium flex items-center gap-2">
                    <Coins class="size-4" />
                    {{ $t('admin.users.show.credits.title') }}
                </h2>
                <span class="text-lg font-semibold tabular-nums" :class="{ 'text-red-500': credits.balance <= 0 }">{{ credits.balance.toLocaleString('fr-FR') }}</span>
            </div>
            <p class="text-xs text-muted-foreground">
                {{ $t('admin.users.show.credits.usage', { calls: credits.usage.calls, credits: credits.usage.credits.toLocaleString('fr-FR'), cost: euros(credits.usage.costEur) }) }}
            </p>

            <form class="flex flex-wrap items-end gap-3" @submit.prevent="adjustCredits">
                <div class="space-y-1 w-32">
                    <Label for="creditAmount">{{ $t('admin.users.show.credits.amount') }}</Label>
                    <Input id="creditAmount" v-model="creditForm.amount" type="number" step="1" placeholder="100" :error="creditForm.errors.amount" />
                </div>
                <div class="space-y-1 flex-1 min-w-48">
                    <Label for="creditReason">{{ $t('admin.users.show.credits.reason') }}</Label>
                    <Input
                        id="creditReason"
                        v-model="creditForm.reason"
                        type="text"
                        maxlength="200"
                        :placeholder="$t('admin.users.show.credits.reasonPlaceholder')"
                        :error="creditForm.errors.reason"
                    />
                </div>
                <Button type="submit" :disabled="creditForm.processing || !creditForm.amount || !creditForm.reason.trim()">{{ $t('admin.users.show.credits.submit') }}</Button>
            </form>
            <p class="text-xs text-muted-foreground">{{ $t('admin.users.show.credits.hint') }}</p>

            <Table v-if="credits.transactions.length">
                <TableHeader>
                    <TableRow>
                        <TableHead>{{ $t('admin.users.show.credits.table.date') }}</TableHead>
                        <TableHead>{{ $t('admin.users.show.credits.table.type') }}</TableHead>
                        <TableHead>{{ $t('admin.users.show.credits.table.description') }}</TableHead>
                        <TableHead class="text-right">{{ $t('admin.users.show.credits.table.amount') }}</TableHead>
                        <TableHead class="text-right">{{ $t('admin.users.show.credits.table.balanceAfter') }}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow v-for="tx in credits.transactions" :key="tx.id">
                        <TableCell class="text-xs whitespace-nowrap">{{ new Date(tx.date).toLocaleString('fr-FR') }}</TableCell>
                        <TableCell class="text-xs">{{ $t(`admin.creditTypes.${tx.type}`) }}</TableCell>
                        <TableCell class="text-xs text-muted-foreground">{{ tx.description ?? '—' }}</TableCell>
                        <TableCell class="text-right tabular-nums" :class="tx.amount < 0 ? 'text-red-500' : 'text-emerald-600'">
                            {{ tx.amount > 0 ? '+' : '' }}{{ tx.amount.toLocaleString('fr-FR') }}
                        </TableCell>
                        <TableCell class="text-right tabular-nums">{{ tx.balanceAfter.toLocaleString('fr-FR') }}</TableCell>
                    </TableRow>
                </TableBody>
            </Table>
            <p v-else class="text-sm text-muted-foreground">{{ $t('admin.users.show.credits.empty') }}</p>
        </div>

        <div class="text-xs text-muted-foreground space-y-0.5 px-1">
            <div>
                {{ $t('admin.users.show.fields.id') }} :
                <span class="font-mono">{{ member.id }}</span>
            </div>
            <div>{{ $t('admin.users.show.fields.createdAt') }} : {{ new Date(member.createdAt).toLocaleString(undefined, { timeZone: 'UTC' }) }}</div>
            <div v-if="member.updatedAt">{{ $t('admin.users.show.fields.updatedAt') }} : {{ new Date(member.updatedAt).toLocaleString(undefined, { timeZone: 'UTC' }) }}</div>
        </div>
    </div>
</template>
