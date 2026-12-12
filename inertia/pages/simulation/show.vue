<script setup lang="ts">
import { ref, computed, nextTick } from 'vue';
import { Head, usePage } from '@inertiajs/vue3';
import type { Data } from '@generated/data';
import { useI18n } from 'vue-i18n';
import { client } from '~/client';
import { Button } from '~/components/ui/button';
import { Link } from '@adonisjs/inertia/vue';
import { Textarea } from '~/components/ui/textarea';
import MonthPicker from '~/components/month-picker.vue';
import { Send, ChevronRight, TrendingUp, TrendingDown, Minus, AlertCircle, Loader2, Pencil, Trash2, Check, X, FileText, Bot, ChevronDown, Coins } from '@lucide/vue';
import { marked } from 'marked';
import { toast } from 'vue-sonner';

interface SimulationIndicators {
    gdp_growth: number;
    unemployment: number;
    inflation: number;
    purchasing_power: number;
    deficit_pct_gdp: number;
    debt_pct_gdp: number;
    sovereign_spread: number;
    trade_balance: number;
    business_confidence: number;
    consumer_confidence: number;
    popularity: number;
    institutional_trust: number;
    social_tension: number;
    security_index: number;
    diplomatic_influence: number;
    energy_independence: number;
    inequality_index: number;
    healthcare_quality: number;
    education_index: number;
    housing_affordability: number;
}

interface SimulationTurn {
    id: string;
    month: string;
    indicators: SimulationIndicators;
    narrative: string;
    events: { title: string; description: string; type: string }[];
}

interface SimulationAnnouncement {
    id: string;
    announcedAtMonth: string;
    effectiveMonth: string | null;
    text: string;
    status: 'pending' | 'processed';
    eventTitle: string | null;
}

type PendingEvent = {
    id: string;
    title: string;
    description: string;
    type: 'economic' | 'political' | 'social' | 'international' | 'environmental';
    advisorBrief: string;
};

const props = defineProps<{
    simulation: {
        id: string;
        name: string;
        status: 'active' | 'ended' | 'lost';
        startMonth: string;
        currentMonth: string;
        context: string | null;
    };
    currentIndicators: {
        gdp_growth: number;
        unemployment: number;
        inflation: number;
        purchasing_power: number;
        deficit_pct_gdp: number;
        debt_pct_gdp: number;
        sovereign_spread: number;
        trade_balance: number;
        business_confidence: number;
        consumer_confidence: number;
        popularity: number;
        institutional_trust: number;
        social_tension: number;
        security_index: number;
        diplomatic_influence: number;
        energy_independence: number;
        inequality_index: number;
        healthcare_quality: number;
        education_index: number;
        housing_affordability: number;
    };
    turns: {
        id: string;
        month: string;
        indicators: {
            gdp_growth: number;
            unemployment: number;
            inflation: number;
            purchasing_power: number;
            deficit_pct_gdp: number;
            debt_pct_gdp: number;
            sovereign_spread: number;
            trade_balance: number;
            business_confidence: number;
            consumer_confidence: number;
            popularity: number;
            institutional_trust: number;
            social_tension: number;
            security_index: number;
            diplomatic_influence: number;
            energy_independence: number;
            inequality_index: number;
            healthcare_quality: number;
            education_index: number;
            housing_affordability: number;
        };
        narrative: string;
        events: { title: string; description: string; type: string }[];
    }[];
    announcements: {
        id: string;
        announcedAtMonth: string;
        effectiveMonth: string | null;
        text: string;
        status: 'pending' | 'processed';
        eventTitle: string | null;
    }[];
    pendingEvents: {
        id: string;
        title: string;
        description: string;
        type: 'economic' | 'political' | 'social' | 'international' | 'environmental';
        advisorBrief: string;
    }[];
    currentTurnId: string | null;
    creditInfo: {
        dailyRefillFloor: number;
        estimates: { advanceMonth: number | null; advisor: number | null };
    };
}>();

const { t } = useI18n();

const page = usePage<Data.SharedProps>();
const creditBalance = computed(() => page.props.user?.creditBalance ?? 0);
const outOfCredits = computed(() => creditBalance.value <= 0);

const costEstimates = ref({ ...props.creditInfo.estimates });

function formatCredits(n: number): string {
    return t('simulator.credits.amount', { n: n.toLocaleString('fr-FR') }, n);
}

function updateCreditBalance(balance: unknown) {
    if (page.props.user && typeof balance === 'number') page.props.user.creditBalance = balance;
}

const MONTHS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

function formatMonth(m: string) {
    const [y, mo] = m.split('-');
    return `${MONTHS_FR[parseInt(mo) - 1] ?? mo} ${y}`;
}

function effectiveMonthLabel(ann: SimulationAnnouncement): string | null {
    if (!ann.effectiveMonth || ann.effectiveMonth === ann.announcedAtMonth) return null;
    return ann.status === 'pending'
        ? t('simulator.measures.effectiveMonthPending', { month: formatMonth(ann.effectiveMonth) })
        : t('simulator.measures.effectiveMonthSince', { month: formatMonth(ann.effectiveMonth) });
}

const INDICATORS_CONFIG: { key: keyof SimulationIndicators; goodDirection: 'up' | 'down'; format: (v: number) => string }[] = [
    { key: 'popularity', goodDirection: 'up', format: (v) => `${v.toFixed(0)}%` },
    { key: 'institutional_trust', goodDirection: 'up', format: (v) => `${v.toFixed(0)}/100` },
    { key: 'diplomatic_influence', goodDirection: 'up', format: (v) => `${v.toFixed(0)}/100` },
    { key: 'gdp_growth', goodDirection: 'up', format: (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}%` },
    { key: 'unemployment', goodDirection: 'down', format: (v) => `${v.toFixed(1)}%` },
    { key: 'inflation', goodDirection: 'down', format: (v) => `${v.toFixed(1)}%` },
    { key: 'purchasing_power', goodDirection: 'up', format: (v) => `${v.toFixed(1)}` },
    { key: 'trade_balance', goodDirection: 'up', format: (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)} Md€` },
    { key: 'deficit_pct_gdp', goodDirection: 'down', format: (v) => `${v.toFixed(1)}%` },
    { key: 'debt_pct_gdp', goodDirection: 'down', format: (v) => `${v.toFixed(1)}%` },
    { key: 'sovereign_spread', goodDirection: 'down', format: (v) => `${v.toFixed(0)} pb` },
    { key: 'social_tension', goodDirection: 'down', format: (v) => `${v.toFixed(0)}/100` },
    { key: 'security_index', goodDirection: 'up', format: (v) => `${v.toFixed(0)}/100` },
    { key: 'business_confidence', goodDirection: 'up', format: (v) => `${v.toFixed(0)}/100` },
    { key: 'consumer_confidence', goodDirection: 'up', format: (v) => `${v.toFixed(0)}/100` },
    { key: 'energy_independence', goodDirection: 'up', format: (v) => `${v.toFixed(0)}/100` },
    { key: 'inequality_index', goodDirection: 'up', format: (v) => `${v.toFixed(0)}/100` },
    { key: 'healthcare_quality', goodDirection: 'up', format: (v) => `${v.toFixed(0)}/100` },
    { key: 'education_index', goodDirection: 'up', format: (v) => `${v.toFixed(0)}/100` },
    { key: 'housing_affordability', goodDirection: 'up', format: (v) => `${v.toFixed(0)}/100` },
];

function formatIndicator(conf: (typeof INDICATORS_CONFIG)[number], value: number | undefined): string {
    if (value == null) return '—';
    return conf.format(value);
}

const indicators = ref<SimulationIndicators>({ ...props.currentIndicators });
const turns = ref<SimulationTurn[]>([...props.turns]);
const announcements = ref<SimulationAnnouncement[]>([...props.announcements]);

const currentTurn = computed(() => turns.value.find((t) => t.month === props.simulation.currentMonth) ?? turns.value[turns.value.length - 1]);
const currentAnnouncements = computed(() => announcements.value.filter((a) => a.announcedAtMonth === props.simulation.currentMonth));
const activeTurn = computed(() => selectedTurn.value ?? currentTurn.value);
const turnAnnouncements = computed(() => (activeTurn.value ? announcements.value.filter((a) => a.announcedAtMonth === activeTurn.value!.month) : []));

function indicatorDelta(key: keyof SimulationIndicators): number | null {
    const active = selectedTurn.value ?? turns.value[turns.value.length - 1];
    if (!active) return null;
    const idx = turns.value.findIndex((t) => t.id === active.id);
    if (idx <= 0) return null;
    const prev = turns.value[idx - 1];
    const delta = active.indicators[key] - prev.indicators[key];
    return isNaN(delta) ? null : delta;
}

function deltaColor(key: keyof SimulationIndicators, delta: number | null): string {
    if (delta === null || Math.abs(delta) < 0.01) return 'text-muted-foreground';
    const conf = INDICATORS_CONFIG.find((c) => c.key === key)!;
    const positive = conf.goodDirection === 'up' ? delta > 0 : delta < 0;
    return positive ? 'text-emerald-600' : 'text-red-500';
}

const selectedTurn = ref<SimulationTurn | null>(null);
const announcementText = ref('');
const announcementEffectiveMonth = ref<string | null>(null);
const isSaving = ref(false);
const isUploading = ref(false);
const isAdvancing = ref(false);
const respondingEventId = ref<string | null>(null);
const announceError = ref('');
const uploadError = ref('');
const pendingEvents = ref<PendingEvent[]>([...props.pendingEvents]);
const pendingEventResponses = ref<Record<string, string>>({});
const advanceError = ref('');
const editingId = ref<string | null>(null);
const editingText = ref('');
const editingEffectiveMonth = ref<string | null>(null);
const fileInput = ref<HTMLInputElement | null>(null);

function csrfToken(): string {
    return decodeURIComponent(
        document.cookie
            .split('; ')
            .find((r) => r.startsWith('XSRF-TOKEN='))
            ?.split('=')[1] ?? ''
    );
}

async function uploadFile(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!fileInput.value) return;
    fileInput.value.value = '';
    if (!file) return;

    isUploading.value = true;
    uploadError.value = '';

    const form = new FormData();
    form.append('file', file);

    try {
        const res = await fetch(`/simulation/${props.simulation.id}/upload`, {
            method: 'POST',
            headers: { 'X-XSRF-TOKEN': csrfToken() },
            body: form,
        });
        const json = await res.json();
        if (!res.ok) {
            uploadError.value = json.error ?? `Erreur ${res.status}`;
        } else {
            announcements.value.push({ id: json.id, text: json.text, announcedAtMonth: json.announcedAtMonth, effectiveMonth: null, status: 'pending', eventTitle: null });
        }
    } catch {
        uploadError.value = "Erreur réseau lors de l'upload";
    }

    isUploading.value = false;
}

async function announce() {
    if (!announcementText.value.trim() || isSaving.value) return;
    isSaving.value = true;
    announceError.value = '';
    const [data, error] = await client
        .request('simulator.announce', {
            params: { id: props.simulation.id },
            body: { text: announcementText.value, effectiveMonth: announcementEffectiveMonth.value ?? undefined },
        })
        .safe();
    if (error) {
        announceError.value = String((error.response as any)?.error ?? error.message ?? `Erreur ${error.status}`);
    } else {
        announcements.value.push({ id: data.id, text: data.text, announcedAtMonth: data.announcedAtMonth, effectiveMonth: data.effectiveMonth ?? null, status: 'pending', eventTitle: null });
        announcementText.value = '';
        announcementEffectiveMonth.value = null;
    }
    isSaving.value = false;
}

function startEdit(ann: SimulationAnnouncement) {
    editingId.value = ann.id;
    editingText.value = ann.text;
    editingEffectiveMonth.value = ann.effectiveMonth ?? null;
}

function cancelEdit() {
    editingId.value = null;
    editingText.value = '';
    editingEffectiveMonth.value = null;
}

async function saveEdit() {
    if (!editingText.value.trim() || !editingId.value) return;
    const id = editingId.value;
    const [data, error] = await client
        .request('simulator.updateAnnouncement', {
            params: { id: props.simulation.id, announcementId: id },
            body: { text: editingText.value, effectiveMonth: editingEffectiveMonth.value ?? undefined },
        })
        .safe();
    if (!error) {
        const ann = announcements.value.find((a) => a.id === id);
        if (ann) {
            ann.text = data.text;
            ann.effectiveMonth = data.effectiveMonth ?? null;
        }
        cancelEdit();
    }
}

async function deleteAnnouncement(id: string) {
    const [, error] = await client
        .request('simulator.destroyAnnouncement', {
            params: { id: props.simulation.id, announcementId: id },
        })
        .safe();
    if (!error) {
        announcements.value = announcements.value.filter((a) => a.id !== id);
    }
}

interface AdvisorMessage {
    role: 'user' | 'assistant';
    content: string;
    /** Crédits débités pour cette réponse. */
    credits?: number;
}

const advisorOpen = ref(false);
const advisorMessages = ref<AdvisorMessage[]>([]);
const advisorInput = ref('');
const isAdvisorThinking = ref(false);
const chatContainer = ref<HTMLElement | null>(null);

function renderMd(text: string): string {
    return marked(text, { async: false }) as string;
}

function scrollToBottom() {
    nextTick(() => {
        if (chatContainer.value) chatContainer.value.scrollTop = chatContainer.value.scrollHeight;
    });
}

async function askAdvisor(question: string) {
    if (!question.trim() || isAdvisorThinking.value) return;

    advisorOpen.value = true;
    advisorMessages.value.push({ role: 'user', content: question });
    advisorMessages.value.push({ role: 'assistant', content: '' });
    if (advisorInput.value === question) advisorInput.value = '';
    isAdvisorThinking.value = true;
    scrollToBottom();

    const lastIdx = advisorMessages.value.length - 1;
    const messages = advisorMessages.value.slice(0, -1).map((m) => ({ role: m.role, content: m.content }));

    try {
        const res = await fetch(`/simulation/${props.simulation.id}/advisor`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': csrfToken() },
            body: JSON.stringify({ messages }),
        });

        if (res.status === 402 || res.status === 409) {
            const json = await res.json().catch(() => ({}));
            if (res.status === 402) updateCreditBalance(json.balance);
            advisorMessages.value[lastIdx].content = json.error ?? `Erreur ${res.status}`;
            isAdvisorThinking.value = false;
            return;
        }
        if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let assistantText = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';
            for (const line of lines) {
                if (!line.startsWith('data: ')) continue;
                const data = line.slice(6);
                if (data === '[DONE]') break;
                try {
                    const parsed = JSON.parse(data);
                    if (parsed.text) {
                        assistantText += parsed.text;
                        advisorMessages.value[lastIdx].content = assistantText;
                    }
                    if (parsed.credits) {
                        updateCreditBalance(parsed.credits.balance);
                        advisorMessages.value[lastIdx].credits = parsed.credits.charged;
                        costEstimates.value.advisor = parsed.credits.charged;
                    }
                    if (parsed.error) advisorMessages.value[lastIdx].content = `Erreur : ${parsed.error}`;
                } catch {}
            }
        }
        scrollToBottom();
    } catch {
        advisorMessages.value[lastIdx].content = 'Erreur lors de la communication avec le conseiller.';
    }

    if (!advisorMessages.value[lastIdx].content) advisorMessages.value.pop();
    isAdvisorThinking.value = false;
}

async function nextMonth() {
    if (isAdvancing.value) return;
    isAdvancing.value = true;
    advanceError.value = '';
    const [data, error] = await client
        .request('simulator.nextMonth', {
            params: { id: props.simulation.id },
        })
        .safe();
    if (error) {
        const body = error.response as any;
        if (error.status === 402) updateCreditBalance(body?.balance);
        else advanceError.value = String(body?.error ?? error.message ?? `Erreur ${error.status}`);
    } else {
        updateCreditBalance(data.credits?.balance);
        if (data.credits?.charged) {
            costEstimates.value.advanceMonth = data.credits.charged;
            toast(t('simulator.credits.charged', { amount: formatCredits(data.credits.charged) }));
        }
        turns.value.push({
            id: data.currentTurnId ?? crypto.randomUUID(),
            month: data.month,
            indicators: data.indicators,
            narrative: data.narrative,
            events: data.events,
        });
        indicators.value = { ...data.indicators };
        props.simulation.currentMonth = data.month;
        announcements.value = announcements.value.map((a) => (a.status === 'pending' && (!a.effectiveMonth || a.effectiveMonth <= data.month) ? { ...a, status: 'processed' } : a));
        pendingEvents.value = data.pendingEvents ?? [];
        pendingEventResponses.value = {};
    }
    isAdvancing.value = false;
}

async function respondEvent(eventId: string, skip: boolean) {
    if (respondingEventId.value) return;
    respondingEventId.value = eventId;
    const response = skip ? '' : (pendingEventResponses.value[eventId] ?? '').trim();
    const event = pendingEvents.value.find((e) => e.id === eventId);
    const eventTitle = event?.title ?? '';
    const [data] = await client
        .request('simulator.respondEvent', {
            params: { id: props.simulation.id },
            body: { eventId, response },
        })
        .safe();
    if (!skip && response && data?.announcementId) {
        announcements.value.push({
            id: data.announcementId,
            announcedAtMonth: props.simulation.currentMonth,
            effectiveMonth: null,
            text: response,
            status: 'pending',
            eventTitle,
        });
    }
    pendingEvents.value = pendingEvents.value.filter((e) => e.id !== eventId);
    delete pendingEventResponses.value[eventId];
    respondingEventId.value = null;
}

const EVENT_TYPE_COLORS: Record<string, string> = {
    economic: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
    political: 'bg-purple-500/10 text-purple-600 border-purple-500/20',
    social: 'bg-orange-500/10 text-orange-600 border-orange-500/20',
    international: 'bg-teal-500/10 text-teal-600 border-teal-500/20',
    environmental: 'bg-green-500/10 text-green-600 border-green-500/20',
};
</script>

<template>
    <Head :title="simulation.name" />
    <div class="flex gap-6 h-[calc(100vh-8rem)] min-h-0 pt-28 px-[8%] pb-6">
        <!-- Timeline sidebar -->
        <aside class="w-44 shrink-0 flex flex-col gap-1 overflow-y-auto pr-1">
            <button
                v-for="turn in [...turns].reverse()"
                :key="turn.id"
                :class="[
                    'w-full text-left px-3 py-2 rounded-md text-sm transition-colors',
                    turn.month === simulation.currentMonth && !selectedTurn
                        ? 'bg-primary text-primary-foreground font-medium'
                        : selectedTurn?.id === turn.id
                          ? 'bg-accent font-medium'
                          : 'hover:bg-accent/60 text-muted-foreground',
                ]"
                @click="selectedTurn = selectedTurn?.id === turn.id ? null : turn"
            >
                {{ formatMonth(turn.month).replace(/^\w/, (c) => c.toUpperCase()) }}
            </button>
        </aside>

        <!-- Main content -->
        <div class="flex-1 min-w-0 flex flex-col gap-5 overflow-y-auto pr-4">
            <!-- Month header -->
            <div class="flex items-center justify-between">
                <div>
                    <h2 class="text-lg font-semibold">{{ formatMonth(selectedTurn ? selectedTurn.month : simulation.currentMonth) }}</h2>
                    <p v-if="simulation.context" class="text-xs text-muted-foreground mt-0.5">{{ simulation.context }}</p>
                </div>
                <Button v-if="selectedTurn" size="sm" variant="outline" @click="selectedTurn = null">
                    {{ $t('simulator.goToCurrentMonth') }}
                </Button>
                <Button v-if="simulation.status === 'active' && !selectedTurn" size="sm" :disabled="isAdvancing || outOfCredits" @click="nextMonth">
                    <Loader2 v-if="isAdvancing" class="size-4 mr-1.5 animate-spin" />
                    <ChevronRight v-else class="size-4 mr-1.5" />
                    {{ $t('simulator.nextMonth') }}
                    <span v-if="costEstimates.advanceMonth" class="ml-1.5 text-xs opacity-70 tabular-nums">· ~{{ formatCredits(costEstimates.advanceMonth) }}</span>
                </Button>
            </div>

            <p v-if="advanceError" class="text-sm text-red-500 flex items-center gap-1.5">
                <AlertCircle class="size-4" />
                {{ advanceError }}
            </p>

            <div v-if="outOfCredits && simulation.status === 'active'" class="rounded-xl border-2 border-red-400/60 bg-red-50/50 dark:bg-red-950/20 p-4 flex items-start gap-3">
                <Coins class="size-5 text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
                <div class="space-y-1 flex-1">
                    <p class="text-sm font-medium">{{ $t('simulator.credits.exhaustedTitle') }}</p>
                    <p class="text-sm text-muted-foreground">
                        {{ $t('simulator.credits.exhaustedBody', { balance: creditBalance.toLocaleString('fr-FR'), floor: props.creditInfo.dailyRefillFloor }) }}
                    </p>
                </div>
                <Button as-child size="sm" class="shrink-0 gap-1.5">
                    <Link route="credits.index">
                        <Coins class="size-4" aria-hidden="true" />
                        {{ $t('simulator.credits.recharge') }}
                    </Link>
                </Button>
            </div>

            <!-- Pending event panels (several can be active the same month) -->
            <div v-if="pendingEvents.length && !selectedTurn" class="space-y-3">
                <div v-for="event in pendingEvents" :key="event.id" class="rounded-xl border-2 border-amber-400/60 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-3">
                    <div class="flex items-start gap-3">
                        <AlertCircle class="size-4 text-amber-500 mt-0.5 shrink-0" />
                        <div class="flex-1 min-w-0 space-y-1">
                            <div class="flex items-center gap-2 flex-wrap">
                                <span class="text-xs font-medium text-muted-foreground uppercase tracking-wide">{{ $t('simulator.pendingEvent.title') }}</span>
                                <span :class="`text-xs px-1.5 py-0.5 rounded border font-medium ${EVENT_TYPE_COLORS[event.type] ?? ''}`">
                                    {{ $t(`simulator.events.types.${event.type}`) }}
                                </span>
                            </div>
                            <p class="text-sm font-semibold">{{ event.title }}</p>
                            <p class="text-sm text-muted-foreground">{{ event.description }}</p>
                        </div>
                    </div>
                    <div class="rounded-lg bg-card border px-3 py-2 flex gap-2">
                        <Bot class="size-4 text-muted-foreground shrink-0 mt-0.5" />
                        <div>
                            <span class="text-xs font-medium text-muted-foreground">{{ $t('simulator.pendingEvent.advisorLabel') }} —</span>
                            <span class="text-sm italic text-foreground/80">{{ event.advisorBrief }}</span>
                        </div>
                    </div>
                    <Textarea v-model="pendingEventResponses[event.id]" :placeholder="$t('simulator.pendingEvent.responsePlaceholder')" rows="2" class="resize-none text-sm" />
                    <div class="flex justify-end gap-2">
                        <Button variant="ghost" size="sm" :disabled="respondingEventId === event.id" @click="respondEvent(event.id, true)">
                            {{ $t('simulator.pendingEvent.skip') }}
                        </Button>
                        <Button size="sm" :disabled="respondingEventId === event.id || !(pendingEventResponses[event.id] ?? '').trim()" @click="respondEvent(event.id, false)">
                            <Loader2 v-if="respondingEventId === event.id" class="size-4 mr-1.5 animate-spin" />
                            {{ $t('simulator.pendingEvent.respond') }}
                        </Button>
                    </div>
                </div>
            </div>

            <!-- Indicators grid -->
            <div class="grid grid-cols-5 gap-3">
                <div v-for="conf in INDICATORS_CONFIG" :key="conf.key" class="rounded-lg border bg-card p-3 space-y-1">
                    <p class="text-xs text-muted-foreground font-medium">{{ $t(`simulator.indicators.${conf.key}`) }}</p>
                    <p class="text-xl font-bold tabular-nums">
                        {{ formatIndicator(conf, (selectedTurn ?? currentTurn)?.indicators[conf.key] ?? indicators[conf.key]) }}
                    </p>
                    <div class="flex items-center gap-1 text-xs">
                        <template v-if="indicatorDelta(conf.key) !== null">
                            <TrendingUp v-if="(indicatorDelta(conf.key) ?? 0) > 0.005" class="size-3" :class="deltaColor(conf.key, indicatorDelta(conf.key))" />
                            <TrendingDown v-else-if="(indicatorDelta(conf.key) ?? 0) < -0.005" class="size-3" :class="deltaColor(conf.key, indicatorDelta(conf.key))" />
                            <Minus v-else class="size-3 text-muted-foreground" />
                            <span :class="deltaColor(conf.key, indicatorDelta(conf.key))">{{ (indicatorDelta(conf.key) ?? 0) > 0 ? '+' : '' }}{{ (indicatorDelta(conf.key) ?? 0).toFixed(1) }}</span>
                        </template>
                    </div>
                </div>
            </div>

            <!-- Narrative -->
            <div v-if="(selectedTurn ?? currentTurn)?.narrative" class="rounded-lg border bg-card p-4 space-y-3">
                <h3 class="text-sm font-medium">{{ $t('simulator.chronicle') }}</h3>
                <div class="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                    {{ (selectedTurn ?? currentTurn)?.narrative }}
                </div>
            </div>

            <!-- Events -->
            <div v-if="(selectedTurn ?? currentTurn)?.events?.length" class="space-y-2">
                <h3 class="text-sm font-medium">{{ $t('simulator.events.title') }}</h3>
                <div class="grid gap-2">
                    <div v-for="event in (selectedTurn ?? currentTurn)?.events" :key="event.title" class="rounded-lg border p-3 space-y-1">
                        <div class="flex items-center gap-2">
                            <span :class="`text-xs px-1.5 py-0.5 rounded border font-medium ${EVENT_TYPE_COLORS[event.type] ?? 'bg-muted text-muted-foreground border-border'}`">
                                {{ $t(`simulator.events.types.${event.type}`) }}
                            </span>
                            <span class="text-sm font-medium">{{ event.title }}</span>
                        </div>
                        <p class="text-xs text-muted-foreground">{{ event.description }}</p>
                    </div>
                </div>
            </div>

            <!-- Measures announced this turn (read-only for past months) -->
            <div v-if="(selectedTurn || simulation.status !== 'active') && turnAnnouncements.length" class="space-y-2">
                <h3 class="text-sm font-medium">{{ $t('simulator.measures.announced') }}</h3>
                <div class="grid gap-2">
                    <div v-for="ann in turnAnnouncements" :key="ann.id" class="rounded-lg border bg-card p-3">
                        <p v-if="ann.eventTitle" class="text-xs text-amber-600 font-medium mb-1 flex items-center gap-1">
                            <Bot class="size-3" />
                            {{ ann.eventTitle }}
                        </p>
                        <p v-if="effectiveMonthLabel(ann)" class="text-xs text-muted-foreground font-medium mb-1">{{ effectiveMonthLabel(ann) }}</p>
                        <p class="text-sm leading-relaxed">{{ ann.text }}</p>
                    </div>
                </div>
            </div>

            <!-- Draft queue (current month, active sim) -->
            <div v-if="!selectedTurn && simulation.status === 'active'" class="space-y-2">
                <h3 class="text-sm font-medium">
                    {{ $t('simulator.measures.planned') }}
                    <span v-if="currentAnnouncements.length" class="ml-1.5 text-xs font-normal text-muted-foreground">
                        ({{ currentAnnouncements.length }} — {{ $t('simulator.measures.willBeProcessed') }})
                    </span>
                </h3>

                <div v-for="ann in currentAnnouncements" :key="ann.id" class="rounded-lg border bg-card p-3">
                    <template v-if="editingId === ann.id">
                        <Textarea v-model="editingText" rows="2" class="resize-none text-sm mb-2" />
                        <div class="flex items-center gap-2 mb-2">
                            <label class="text-xs text-muted-foreground shrink-0">{{ $t('simulator.measures.effectiveMonth') }}</label>
                            <MonthPicker v-model="editingEffectiveMonth" :min="simulation.currentMonth" />
                        </div>
                        <div class="flex gap-2 justify-end">
                            <Button size="sm" variant="ghost" @click="cancelEdit">
                                <X class="size-3.5 mr-1" />
                                {{ $t('simulator.measures.cancel') }}
                            </Button>
                            <Button size="sm" :disabled="!editingText.trim()" @click="saveEdit">
                                <Check class="size-3.5 mr-1" />
                                {{ $t('simulator.measures.validate') }}
                            </Button>
                        </div>
                    </template>
                    <template v-else>
                        <p v-if="ann.eventTitle" class="text-xs text-amber-600 font-medium mb-1 flex items-center gap-1">
                            <Bot class="size-3" />
                            {{ ann.eventTitle }}
                        </p>
                        <p v-if="effectiveMonthLabel(ann)" class="text-xs text-muted-foreground font-medium mb-1">{{ effectiveMonthLabel(ann) }}</p>
                        <div class="flex items-start gap-2">
                            <p class="flex-1 text-sm leading-relaxed">{{ ann.text }}</p>
                            <div class="flex gap-1 shrink-0">
                                <Button size="icon" variant="ghost" class="size-7 text-muted-foreground" @click="startEdit(ann)"><Pencil class="size-3.5" /></Button>
                                <Button size="icon" variant="ghost" class="size-7 text-muted-foreground hover:text-destructive" @click="deleteAnnouncement(ann.id)"><Trash2 class="size-3.5" /></Button>
                            </div>
                        </div>
                    </template>
                </div>

                <div class="rounded-lg border border-dashed bg-card p-3 space-y-2">
                    <Textarea v-model="announcementText" :placeholder="$t('simulator.measures.placeholder')" rows="5" class="resize-none" />
                    <div class="flex items-center gap-2">
                        <label class="text-xs text-muted-foreground shrink-0">{{ $t('simulator.measures.effectiveMonth') }}</label>
                        <MonthPicker v-model="announcementEffectiveMonth" :min="simulation.currentMonth" />
                        <span class="text-xs text-muted-foreground">{{ $t('simulator.measures.effectiveMonthHint') }}</span>
                    </div>
                    <p v-if="announceError" class="text-xs text-red-500 flex items-center gap-1">
                        <AlertCircle class="size-3" />
                        {{ announceError }}
                    </p>
                    <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2">
                            <input ref="fileInput" type="file" accept=".pdf" class="hidden" @change="uploadFile" />
                            <Button size="sm" variant="ghost" :disabled="isUploading" class="text-muted-foreground" @click="fileInput?.click()">
                                <Loader2 v-if="isUploading" class="size-4 mr-1.5 animate-spin" />
                                <FileText v-else class="size-4 mr-1.5" />
                                {{ $t('simulator.measures.importFile') }}
                            </Button>
                            <p v-if="uploadError" class="text-xs text-red-500 flex items-center gap-1">
                                <AlertCircle class="size-3" />
                                {{ uploadError }}
                            </p>
                        </div>
                        <Button size="sm" variant="outline" :disabled="!announcementText.trim() || isSaving" @click="announce">
                            <Loader2 v-if="isSaving" class="size-4 mr-1.5 animate-spin" />
                            <Send v-else class="size-4 mr-1.5" />
                            {{ $t('simulator.measures.add') }}
                        </Button>
                    </div>
                </div>
            </div>

            <!-- Historical announcements for selected turn -->
            <div v-if="selectedTurn" class="space-y-2">
                <h3 class="text-sm font-medium">{{ $t('simulator.measures.announced') }}</h3>
                <p v-if="!announcements.filter((a) => a.announcedAtMonth === selectedTurn?.month).length" class="text-sm text-muted-foreground">{{ $t('simulator.measures.none') }}</p>
                <div v-for="ann in announcements.filter((a) => a.announcedAtMonth === selectedTurn?.month)" :key="ann.id" class="rounded-lg border bg-card p-3">
                    <p v-if="effectiveMonthLabel(ann)" class="text-xs text-muted-foreground font-medium mb-1">{{ effectiveMonthLabel(ann) }}</p>
                    <p class="text-sm leading-relaxed">{{ ann.text }}</p>
                </div>
            </div>

            <!-- Advisor -->
            <div class="rounded-xl border bg-card mb-6">
                <button class="flex items-center gap-2 w-full px-4 py-3 hover:bg-accent/40 transition-colors text-left" @click="advisorOpen = !advisorOpen">
                    <Bot class="size-4 text-muted-foreground shrink-0" />
                    <span class="text-sm font-medium flex-1">{{ $t('simulator.advisor.title') }}</span>
                    <ChevronDown class="size-4 text-muted-foreground transition-transform duration-200" :class="{ 'rotate-180': advisorOpen }" />
                </button>

                <div v-if="advisorOpen" class="border-t">
                    <!-- Messages -->
                    <div ref="chatContainer" class="max-h-[36rem] overflow-y-auto p-4 space-y-4">
                        <p v-if="!advisorMessages.length" class="text-sm text-muted-foreground text-center py-6">
                            {{ $t('simulator.advisor.empty') }}
                        </p>

                        <div v-for="(msg, i) in advisorMessages" :key="i">
                            <div v-if="msg.role === 'user'" class="flex justify-end">
                                <div class="bg-primary text-primary-foreground rounded-2xl rounded-tr-sm px-4 py-2 max-w-sm text-sm">{{ msg.content }}</div>
                            </div>
                            <div v-else class="flex gap-3">
                                <div class="size-7 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
                                    <Bot class="size-3.5 text-muted-foreground" />
                                </div>
                                <div class="flex-1 pt-0.5 min-w-0">
                                    <template v-if="msg.content">
                                        <div class="advisor-content" v-html="renderMd(msg.content)" />
                                        <span v-if="isAdvisorThinking && i === advisorMessages.length - 1" class="inline-block w-0.5 h-3.5 bg-foreground ml-0.5 animate-pulse align-middle" />
                                        <p v-if="msg.credits" class="mt-1 text-xs text-muted-foreground tabular-nums">−{{ formatCredits(msg.credits) }}</p>
                                    </template>
                                    <template v-else-if="isAdvisorThinking">
                                        <span class="flex items-center gap-1 py-1">
                                            <span class="size-1.5 rounded-full bg-muted-foreground/60 animate-bounce" style="animation-delay: 0ms" />
                                            <span class="size-1.5 rounded-full bg-muted-foreground/60 animate-bounce" style="animation-delay: 150ms" />
                                            <span class="size-1.5 rounded-full bg-muted-foreground/60 animate-bounce" style="animation-delay: 300ms" />
                                        </span>
                                    </template>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Quick actions -->
                    <div class="px-4 py-2 border-t flex gap-2 flex-wrap">
                        <Button size="sm" variant="secondary" :disabled="isAdvisorThinking || outOfCredits" @click="askAdvisor(t('simulator.advisor.recommendationsPrompt'))">
                            {{ $t('simulator.advisor.recommendations') }}
                        </Button>
                        <Button size="sm" variant="secondary" :disabled="isAdvisorThinking || outOfCredits" @click="askAdvisor(t('simulator.advisor.risksPrompt'))">
                            {{ $t('simulator.advisor.risks') }}
                        </Button>
                        <Button size="sm" variant="secondary" :disabled="isAdvisorThinking || outOfCredits" @click="askAdvisor(t('simulator.advisor.balancePrompt'))">
                            {{ $t('simulator.advisor.balance') }}
                        </Button>
                    </div>

                    <!-- Input -->
                    <div class="p-4 flex gap-2">
                        <Textarea
                            v-model="advisorInput"
                            :placeholder="$t('simulator.advisor.placeholder')"
                            rows="1"
                            class="resize-none flex-1"
                            @keydown.enter.prevent.exact="!isAdvisorThinking && !outOfCredits && advisorInput.trim() && askAdvisor(advisorInput)"
                        />
                        <Button size="icon" class="shrink-0" :disabled="!advisorInput.trim() || isAdvisorThinking || outOfCredits" @click="askAdvisor(advisorInput)">
                            <Send class="size-4" />
                        </Button>
                    </div>
                    <p v-if="costEstimates.advisor" class="px-4 pb-3 -mt-2 text-xs text-muted-foreground tabular-nums">
                        {{ $t('simulator.credits.advisorEstimate', { amount: formatCredits(costEstimates.advisor) }) }}
                    </p>
                </div>
            </div>
        </div>
    </div>
</template>
