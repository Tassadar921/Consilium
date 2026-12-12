import { test } from '@japa/runner';
import { computeUsageCost, findModelPricing } from '#helpers/credit_pricing_helper';
import creditsConfig, { type CreditsConfig } from '#config/credits';

const config: CreditsConfig = {
    ...creditsConfig,
    creditsPerEuro: 100,
    costMultiplier: 3,
    pricing: { 'claude-sonnet-4-6': { input: 3, output: 15, cacheWrite: 3.75, cacheRead: 0.3 } },
    fallbackPricing: { input: 10, output: 50, cacheWrite: 12.5, cacheRead: 1 },
};

test.group('Credit pricing', () => {
    test('converts token usage to micro-dollars then to credits', ({ assert }) => {
        // 8 000 × 3 + 1 500 × 15 = 46 500 µ$ = 0,0465 $ → × 0,9 × 3 = 0,12555 € → 12,555 crédits → 13
        const cost = computeUsageCost('claude-sonnet-4-6', { input_tokens: 8000, output_tokens: 1500 }, 0.9, config);
        assert.deepEqual(cost, { costMicroUsd: 46500, credits: 13, knownModel: true });
    });

    test('bills cache writes and reads at their own rates', ({ assert }) => {
        const cost = computeUsageCost('claude-sonnet-4-6', { input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 1000, cache_read_input_tokens: 10000 }, 0.9, config);
        assert.equal(cost.costMicroUsd, 3750 + 3000);
    });

    test('charges at least one credit per call', ({ assert }) => {
        assert.equal(computeUsageCost('claude-sonnet-4-6', { input_tokens: 1, output_tokens: 1 }, 0.9, config).credits, 1);
    });

    test('does not round up a float artefact into an extra credit', ({ assert }) => {
        // 100 000 µ$ × 0,9 × 3 × 100 = exactement 27 crédits
        const exact: CreditsConfig = { ...config, pricing: { m: { input: 1, output: 0, cacheWrite: 0, cacheRead: 0 } } };
        assert.equal(computeUsageCost('m', { input_tokens: 100000, output_tokens: 0 }, 0.9, exact).credits, 27);
    });

    test('matches dated model ids by prefix and falls back for unknown models', ({ assert }) => {
        assert.isTrue(findModelPricing('claude-sonnet-4-6-20260101', config).known);
        const unknown = findModelPricing('claude-unknown', config);
        assert.isFalse(unknown.known);
        assert.deepEqual(unknown.pricing, config.fallbackPricing);
    });
});
