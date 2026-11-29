import test from 'node:test';
import assert from 'node:assert/strict';
import { encryptPii, decryptPii, maskPii } from './pii-vault.js';

test('PII Vault: encrypts and decrypts sensitive values round-trip', () => {
  const originalNik = '3671012345678901';
  const encrypted = encryptPii(originalNik);

  assert.ok(encrypted.startsWith('pii:v1:'));
  assert.notEqual(encrypted, originalNik);

  const decrypted = decryptPii(encrypted);
  assert.equal(decrypted, originalNik);
});

test('PII Vault: handles null, undefined, empty, and non-encrypted values gracefully', () => {
  assert.equal(encryptPii(null), null);
  assert.equal(encryptPii(''), '');
  assert.equal(decryptPii('plaintext_unencrypted'), 'plaintext_unencrypted');
});

test('PII Vault: masks NIK and bank accounts properly for PDP compliance', () => {
  const nik = '3671012345678901';
  const maskedNik = maskPii(nik, 'nik');
  assert.equal(maskedNik, '3671 •••• •••• 8901');

  const encNik = encryptPii(nik);
  const maskedEncNik = maskPii(encNik, 'nik');
  assert.equal(maskedEncNik, '3671 •••• •••• 8901');

  const rek = '1234567890';
  const maskedRek = maskPii(rek, 'bank_account');
  assert.equal(maskedRek, '•••• 7890');
});
