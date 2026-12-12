import cache from '@adonisjs/cache/services/main';
import logger from '@adonisjs/core/services/logger';
import creditsConfig from '#config/credits';

/** Taux de référence publié chaque jour ouvré vers 16 h (heure de Francfort) par la Banque centrale européenne. */
const ECB_DAILY_URL = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml';
const CACHE_KEY = 'exchange-rate:usd-eur';

export default class ExchangeRateService {
    /** Combien d'euros vaut 1 USD. Taux BCE mis en cache 12 h ; repli sur la configuration si la BCE est injoignable. */
    async usdToEur(): Promise<number> {
        try {
            return await cache.getOrSet({ key: CACHE_KEY, ttl: '12h', factory: () => this.fetchEcbUsdToEur() });
        } catch (err) {
            logger.warn({ err }, 'Taux BCE indisponible : taux de repli appliqué');
            // On mémorise le repli 1 h pour ne pas ralentir chaque appel tant que la BCE ne répond pas.
            await cache.set({ key: CACHE_KEY, value: creditsConfig.fallbackUsdToEur, ttl: '1h' }).catch(() => {});
            return creditsConfig.fallbackUsdToEur;
        }
    }

    private async fetchEcbUsdToEur(): Promise<number> {
        const res = await fetch(ECB_DAILY_URL, { signal: AbortSignal.timeout(5000) });
        if (!res.ok) throw new Error(`ECB HTTP ${res.status}`);

        // La BCE publie des taux « 1 EUR = x devise » : on inverse pour obtenir USD → EUR.
        const body = await res.text();
        const match = body.match(/currency=['"]USD['"]\s+rate=['"]([\d.]+)['"]/);
        const eurToUsd = match ? Number(match[1]) : Number.NaN;
        if (!Number.isFinite(eurToUsd) || eurToUsd < 0.5 || eurToUsd > 2) throw new Error(`ECB USD rate invalid: ${match?.[1]}`);

        return 1 / eurToUsd;
    }
}
