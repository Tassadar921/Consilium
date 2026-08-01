import { DateTime } from 'luxon';
import vine, { VineDate } from '@vinejs/vine';
const fieldMessages = {
    content: {
        defined: 'Le texte de la traduction est requis',
        string: 'Le texte de la traduction est requis',
        required: 'Le texte de la traduction est requis',
    },
    code: {
        defined: 'Le code du paragraphe est requis',
        string: 'Le code du paragraphe est requis',
        required: 'Le code du paragraphe est requis',
        minLength: 'Le code du paragraphe est requis',
    },
};
const genericMessages = {
    defined: 'Ce champ est requis',
    string: 'Ce champ est requis',
    required: 'Ce champ est requis',
    minLength: 'Trop court',
    maxLength: 'Trop long',
    enum: 'Valeur non autorisée',
    uuid: 'Identifiant invalide',
    array: 'Ajoutez au moins un paragraphe',
};
vine.messagesProvider = {
    getMessage(field, rule, _meta) {
        const leaf = field.split('.').pop() ?? field;
        return fieldMessages[leaf]?.[rule] ?? genericMessages[rule] ?? 'Valeur invalide';
    },
};
VineDate.transform((value) => DateTime.fromJSDate(value));
