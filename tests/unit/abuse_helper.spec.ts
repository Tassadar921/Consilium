import { test } from '@japa/runner';
import { canonicalEmail, hashIdentifier } from '#helpers/abuse_helper';

test.group('Abuse helper', () => {
    test('treats Gmail aliases as the same mailbox', ({ assert }) => {
        assert.equal(canonicalEmail('Jean.Dupont+consilium@GoogleMail.com'), 'jeandupont@gmail.com');
        assert.equal(canonicalEmail(' jeandupont@gmail.com '), 'jeandupont@gmail.com');
    });

    test('strips sub-addressing but keeps dots on other providers', ({ assert }) => {
        assert.equal(canonicalEmail('jean.dupont+2@orange.fr'), 'jean.dupont@orange.fr');
    });

    test('hashes deterministically without exposing the value', ({ assert }) => {
        const hash = hashIdentifier('192.0.2.1');
        assert.equal(hash, hashIdentifier('192.0.2.1'));
        assert.notInclude(hash, '192');
        assert.lengthOf(hash, 64);
    });
});
