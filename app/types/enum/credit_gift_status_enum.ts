export enum CreditGiftStatusEnum {
    /** Payé, en attente que le destinataire crée ou active son compte. */
    PENDING = 'pending',
    CLAIMED = 'claimed',
    /** Non réclamé avant expiration : crédits rendus à l'acheteur (ou perdus si son compte n'existe plus). */
    RETURNED = 'returned',
}

export default CreditGiftStatusEnum;
