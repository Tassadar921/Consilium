import creditsConfig, { type CreditsConfig, type ModelPricing } from '#config/credits';

export type TokenUsage = {
    input_tokens: number;
    output_tokens: number;
    cache_creation_input_tokens?: number | null;
    cache_read_input_tokens?: number | null;
};

export type UsageCost = {
    /** Coût réel Anthropic en micro-dollars (1 USD = 1 000 000). */
    costMicroUsd: number;
    /** Crédits à débiter au joueur (au moins 1 par appel). */
    credits: number;
    /** Faux si le modèle est absent de la grille et que le tarif de repli a été appliqué. */
    knownModel: boolean;
};

export function findModelPricing(model: string, config: CreditsConfig = creditsConfig): { pricing: ModelPricing; known: boolean } {
    if (config.pricing[model]) return { pricing: config.pricing[model], known: true };

    // Identifiants datés ou suffixés (ex. « claude-sonnet-4-6-20260101 ») : on prend la clé la plus longue qui préfixe le modèle.
    const prefix = Object.keys(config.pricing)
        .filter((key) => model.startsWith(key))
        .sort((a, b) => b.length - a.length)[0];

    return prefix ? { pricing: config.pricing[prefix], known: true } : { pricing: config.fallbackPricing, known: false };
}

export function computeUsageCost(model: string, usage: TokenUsage, usdToEur: number, config: CreditsConfig = creditsConfig): UsageCost {
    const { pricing, known } = findModelPricing(model, config);

    // Un prix en USD par million de tokens, multiplié par un nombre de tokens, donne directement des micro-dollars.
    const costMicroUsd = Math.ceil(
        usage.input_tokens * pricing.input +
            usage.output_tokens * pricing.output +
            (usage.cache_creation_input_tokens ?? 0) * pricing.cacheWrite +
            (usage.cache_read_input_tokens ?? 0) * pricing.cacheRead
    );

    const priceEur = (costMicroUsd / 1_000_000) * usdToEur * config.costMultiplier;
    // toFixed évite qu'une erreur d'arrondi flottant (13.0000000001) ne fasse payer un crédit de trop.
    const credits = Math.max(1, Math.ceil(Number((priceEur * config.creditsPerEuro).toFixed(6))));

    return { costMicroUsd, credits, knownModel: known };
}
