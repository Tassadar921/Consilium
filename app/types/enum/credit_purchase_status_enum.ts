export enum CreditPurchaseStatusEnum {
    /** Session de paiement ouverte, pas encore payée (ou abandonnée). */
    PENDING = 'pending',
    PAID = 'paid',
    /** Remboursé depuis Stripe : les crédits non consommés ont été retirés. */
    REFUNDED = 'refunded',
    /** Paiement contesté par le titulaire de la carte : les crédits non consommés ont été retirés. */
    DISPUTED = 'disputed',
}

export default CreditPurchaseStatusEnum;
