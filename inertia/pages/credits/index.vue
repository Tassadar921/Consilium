<script setup lang="ts">
import { computed } from 'vue';
import { Head, useForm } from '@inertiajs/vue3';
import { Link } from '@adonisjs/inertia/vue';
import { urlFor } from '~/client';
import { Button } from '~/components/ui/button';
import { Checkbox } from '~/components/ui/checkbox';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import { Textarea } from '~/components/ui/textarea';
import { Coins, Gift, Lock } from '@lucide/vue';

const props = defineProps<{
    balance: number;
    packs: { lookupKey: string; credits: number; amountCents: number; currency: string }[];
    vatMention: string | null;
    gifts: { maxPerDay: number; expiryMonths: number; messageMaxLength: number };
    preselected: string | null;
}>();

const form = useForm({
    lookupKey: props.packs.find((p) => p.lookupKey === props.preselected)?.lookupKey ?? props.packs[0]?.lookupKey ?? '',
    withdrawalWaiver: false,
    isGift: false,
    giftEmail: '',
    giftEmailConfirmation: '',
    giftMessage: '',
});

const formatPrice = (cents: number, currency: string) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: currency.toUpperCase() }).format(cents / 100);

// Bonus affiché par rapport au pack d'entrée (crédits par euro).
const baseRate = computed(() => {
    const first = props.packs[0];
    return first ? first.credits / first.amountCents : 0;
});
const bonusOf = (pack: { credits: number; amountCents: number }) => (baseRate.value ? Math.round((pack.credits / pack.amountCents / baseRate.value - 1) * 100) : 0);

const selected = computed(() => props.packs.find((p) => p.lookupKey === form.lookupKey) ?? null);

function submit() {
    form.transform((data) => ({
        lookupKey: data.lookupKey,
        withdrawalWaiver: data.withdrawalWaiver,
        isGift: data.isGift,
        ...(data.isGift ? { giftEmail: data.giftEmail, giftEmailConfirmation: data.giftEmailConfirmation, giftMessage: data.giftMessage || undefined } : {}),
    })).post(urlFor('credits.checkout'));
}
</script>

<template>
    <Head :title="$t('credits.title')">
        <meta name="robots" content="noindex" />
    </Head>
    <div class="min-h-screen pt-32 pb-24 px-[8%]">
        <form class="max-w-2xl mx-auto space-y-8" @submit.prevent="submit">
            <div class="space-y-2">
                <h1 class="font-serif text-3xl font-light text-slate-800 dark:text-slate-100">{{ $t('credits.title') }}</h1>
                <p class="text-sm flex items-center gap-1.5 tabular-nums" :class="balance <= 0 ? 'text-red-500' : 'text-muted-foreground'">
                    <Coins class="size-4" aria-hidden="true" />
                    {{ $t('credits.balance', { n: balance.toLocaleString('fr-FR') }) }}
                </p>
            </div>

            <p v-if="!packs.length" class="text-sm text-red-500">{{ $t('credits.unavailable') }}</p>

            <template v-else>
                <p class="text-sm text-muted-foreground">{{ $t('credits.intro') }}</p>

                <fieldset class="grid gap-3 sm:grid-cols-2">
                    <legend class="sr-only">{{ $t('credits.title') }}</legend>
                    <label
                        v-for="pack in packs"
                        :key="pack.lookupKey"
                        class="relative cursor-pointer rounded-xl border-2 p-4 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-amber-500"
                        :class="form.lookupKey === pack.lookupKey ? 'border-amber-500 bg-amber-50/60 dark:bg-amber-950/20' : 'border-border hover:border-amber-300'"
                    >
                        <input v-model="form.lookupKey" type="radio" name="lookupKey" :value="pack.lookupKey" class="sr-only" />
                        <span class="block text-lg font-medium tabular-nums">{{ $t('credits.pack.credits', { n: pack.credits.toLocaleString('fr-FR') }) }}</span>
                        <span class="block text-2xl font-serif tabular-nums">{{ formatPrice(pack.amountCents, pack.currency) }}</span>
                        <span v-if="bonusOf(pack) > 0" class="absolute top-3 right-3 text-xs font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                            {{ $t('credits.pack.bonus', { n: bonusOf(pack) }) }}
                        </span>
                    </label>
                </fieldset>
                <p v-if="form.errors.lookupKey" class="text-sm text-red-500">{{ form.errors.lookupKey }}</p>

                <div class="space-y-4 rounded-xl border p-4">
                    <div class="flex items-center gap-3">
                        <Checkbox id="isGift" :model-value="form.isGift" @update:model-value="(v) => (form.isGift = !!v)" />
                        <Label for="isGift" class="flex items-center gap-1.5 cursor-pointer">
                            <Gift class="size-4" aria-hidden="true" />
                            {{ $t('credits.gift.toggle') }}
                        </Label>
                    </div>
                    <div v-if="form.isGift" class="space-y-4">
                        <p class="text-xs text-muted-foreground">{{ $t('credits.gift.hint', { months: gifts.expiryMonths, max: gifts.maxPerDay }) }}</p>
                        <Input v-model="form.giftEmail" name="giftEmail" type="email" :label="$t('credits.gift.email')" :error="form.errors.giftEmail" autocomplete="off" required />
                        <Input
                            v-model="form.giftEmailConfirmation"
                            name="giftEmailConfirmation"
                            type="email"
                            :label="$t('credits.gift.emailConfirmation')"
                            :error="form.errors.giftEmailConfirmation"
                            autocomplete="off"
                            required
                            @paste.prevent
                        />
                        <div class="space-y-2">
                            <Label for="giftMessage">{{ $t('credits.gift.message') }}</Label>
                            <Textarea id="giftMessage" v-model="form.giftMessage" :maxlength="gifts.messageMaxLength" :placeholder="$t('credits.gift.messagePlaceholder')" rows="3" />
                            <p v-if="form.errors.giftMessage" class="text-sm text-red-500">{{ form.errors.giftMessage }}</p>
                        </div>
                    </div>
                </div>

                <div class="space-y-2">
                    <div class="flex items-start gap-3">
                        <Checkbox id="withdrawalWaiver" class="mt-0.5" :model-value="form.withdrawalWaiver" @update:model-value="(v) => (form.withdrawalWaiver = !!v)" />
                        <Label for="withdrawalWaiver" class="text-sm font-normal leading-relaxed cursor-pointer">{{ $t('credits.waiver') }}</Label>
                    </div>
                    <p v-if="form.errors.withdrawalWaiver" class="text-sm text-red-500">{{ form.errors.withdrawalWaiver }}</p>
                </div>

                <div class="space-y-3">
                    <Button type="submit" size="lg" class="w-full gap-2" :disabled="form.processing || !form.withdrawalWaiver || !selected">
                        <Lock class="size-4" aria-hidden="true" />
                        {{ $t('credits.pay', { amount: selected ? formatPrice(selected.amountCents, selected.currency) : '' }) }}
                    </Button>
                    <p class="text-xs text-muted-foreground text-center">
                        <span v-if="vatMention">{{ vatMention }} ·</span>
                        {{ $t('credits.secure') }}
                    </p>
                    <p class="text-xs text-muted-foreground text-center">
                        {{ $t('credits.terms') }}
                        <Link route="terms.show" class="underline underline-offset-2 hover:text-amber-700" target="_blank">{{ $t('credits.termsLink') }}</Link>
                        .
                    </p>
                </div>
            </template>
        </form>
    </div>
</template>
