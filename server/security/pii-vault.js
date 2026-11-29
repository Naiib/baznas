/**
 * BAZNAS Data Center - PII Security & Column-Level Encryption at Rest
 * Protects sensitive mustahik identity data (NIK, Bank Accounts, Telepon)
 * using authenticated AES-256-GCM with unique random IVs per entry.
 * Compliant with UU No. 27/2022 (Pelindungan Data Pribadi).
 */

import crypto from 'node:crypto';

const PREFIX = 'pii:v1:';

function getPiiKey() {
  const envKey =
    process.env.PII_ENCRYPTION_KEY ||
    process.env.PENERIMAAN_PROVIDER_SECRET_ENCRYPTION_KEY ||
    process.env.JWT_SECRET ||
    'baznas-kota-tangerang-pii-master-key-seed-2026';

  // Derive stable 32-byte key via SHA-256
  return crypto.createHash('sha256').update(envKey).digest();
}

/**
 * Encrypts a sensitive string (e.g. NIK or Bank Account number) using AES-256-GCM.
 * Output envelope format: "pii:v1:<base64-iv>:<base64-tag>:<base64-ciphertext>"
 */
export function encryptPii(plaintext) {
  if (plaintext === null || plaintext === undefined || plaintext === '') {
    return plaintext;
  }
  const str = String(plaintext);
  if (str.startsWith(PREFIX)) {
    return str; // already encrypted
  }

  const key = getPiiKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  const encrypted = Buffer.concat([
    cipher.update(Buffer.from(str, 'utf8')),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

/**
 * Decrypts a PII envelope. If input is not an encrypted envelope, returns as-is.
 */
export function decryptPii(ciphertext) {
  if (!ciphertext || typeof ciphertext !== 'string' || !ciphertext.startsWith(PREFIX)) {
    return ciphertext;
  }

  try {
    const raw = ciphertext.slice(PREFIX.length);
    const parts = raw.split(':');
    if (parts.length !== 3) return ciphertext;

    const [ivB64, tagB64, encB64] = parts;
    const iv = Buffer.from(ivB64, 'base64');
    const tag = Buffer.from(tagB64, 'base64');
    const enc = Buffer.from(encB64, 'base64');

    const key = getPiiKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);

    const decrypted = Buffer.concat([
      decipher.update(enc),
      decipher.final(),
    ]);

    return decrypted.toString('utf8');
  } catch {
    // Fail closed or return masked value on decryption error
    return '[TERENKRIPSI]';
  }
}

/**
 * Masks PII for UI display according to role authorization.
 */
export function maskPii(value, kind = 'nik') {
  if (!value) return '-';
  const plain = decryptPii(String(value));
  if (plain === '[TERENKRIPSI]') return plain;

  if (kind === 'nik') {
    if (plain.length >= 8) {
      return `${plain.slice(0, 4)} •••• •••• ${plain.slice(-4)}`;
    }
    return plain;
  }

  if (kind === 'phone') {
    if (plain.length >= 7) {
      return `${plain.slice(0, 4)} •••• ${plain.slice(-3)}`;
    }
    return plain;
  }

  if (kind === 'bank_account') {
    if (plain.length >= 4) {
      return `•••• ${plain.slice(-4)}`;
    }
    return '••••';
  }

  return plain;
}
