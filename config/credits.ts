/**
 * Paramètres de la monnaie interne (crédits) et de la facturation des appels Claude.
 *
 * Chaque appel est facturé au coût réel : tokens consommés → coût en USD (grille ci-dessous)
 * → conversion en € → application de la marge → conversion en crédits (arrondi au crédit supérieur).
 */

/** Prix en USD par million de tokens. */
export type ModelPricing = {
    input: number;
    output: number;
    /** Écriture en cache (TTL 5 min) : 1,25 × le prix d'entrée. */
    cacheWrite: number;
    /** Lecture depuis le cache : 0,1 × le prix d'entrée. */
    cacheRead: number;
};

const creditsConfig = {
    /** Nombre de crédits obtenus pour 1 € TTC payé. */
    creditsPerEuro: 100,

    /**
     * Prix facturé au joueur = coût API × ce multiplicateur (validé : ×3).
     * En franchise en base de TVA, le prix payé est entièrement acquis : le coût API en représente ~33 %,
     * avant frais Stripe, hébergement et crédits offerts.
     */
    costMultiplier: 3,

    /**
     * Micro-entreprise en franchise en base de TVA (art. 293 B du CGI) : aucune TVA facturée.
     * Seuils 2026 pour les prestations de services : 37 500 € de CA annuel (41 250 € en seuil majoré, au-delà la TVA
     * s'applique immédiatement). En cas de sortie de la franchise, revoir `costMultiplier` (la TVA à 20 % amputerait la marge).
     */
    vat: {
        applicable: false,
        mention: 'TVA non applicable, art. 293 B du CGI',
    },

    /**
     * Taux USD → EUR (Anthropic facture en dollars). Le taux du jour est lu automatiquement auprès de la BCE
     * (voir ExchangeRateService) ; cette valeur ne sert que si la BCE est injoignable.
     * Valeur BCE du 11/12/2026 : 1 EUR = 1,0820 USD.
     */
    fallbackUsdToEur: 0.9242,

    /** Crédits offerts une seule fois par personne, à la vérification de l'adresse email. */
    signupBonus: 200,

    /** Nombre maximal de bonus d'inscription attribués depuis une même adresse IP sur la période ci-dessous. */
    signupBonusMaxPerIp: 3,
    signupBonusIpWindowDays: 30,

    /** Durée de conservation de l'empreinte d'email d'un bonus attribué (empêche de le toucher à nouveau en recréant un compte). */
    signupBonusEmailRetentionYears: 3,

    /**
     * Recharge quotidienne gratuite : une fois par jour, un solde inférieur au plancher y est remonté
     * (une éventuelle dette d'une action est donc effacée). 15 crédits ≈ un tour de jeu.
     */
    dailyRefill: {
        floor: 15,
        timezone: 'Europe/Paris',
    },

    /**
     * Packs vendus. Le prix vient de Stripe (prix retrouvé par sa lookup key), le nombre de crédits d'ici :
     * Stripe ne décide jamais de ce qui est crédité. Pour changer un pack, créer un nouveau prix Stripe avec une nouvelle clé.
     */
    packs: [
        { lookupKey: 'credits_500', credits: 500 },
        { lookupKey: 'credits_1050', credits: 1050 },
        { lookupKey: 'credits_2200', credits: 2200 },
        { lookupKey: 'credits_4600', credits: 4600 },
    ],

    /** Cadeaux : crédits achetés pour une autre personne, désignée par son email. */
    gifts: {
        /** Un cadeau non réclamé dans ce délai revient à l'acheteur. */
        expiryMonths: 6,
        /** Plafond de cadeaux par acheteur sur 24 h (limite l'usage de cartes volées). */
        maxPerBuyerPerDay: 5,
        messageMaxLength: 300,
    },

    /** Durée de vie maximale (secondes) du verrou « une action IA à la fois » par joueur. */
    actionLockTtlSeconds: 300,

    /** Grille tarifaire Anthropic (API first-party), en USD par million de tokens. */
    pricing: {
        'claude-sonnet-4-6': { input: 3, output: 15, cacheWrite: 3.75, cacheRead: 0.3 },
        'claude-sonnet-5-5': { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 },
        'claude-opus-5-5': { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 },
        'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 },
    } as Record<string, ModelPricing>,

    /** Tarif appliqué à un modèle absent de la grille : volontairement élevé, par prudence. */
    fallbackPricing: { input: 10, output: 50, cacheWrite: 12.5, cacheRead: 1 } as ModelPricing,
};

export type CreditsConfig = typeof creditsConfig;

export default creditsConfig;
