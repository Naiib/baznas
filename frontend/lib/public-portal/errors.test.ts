import { describe, expect, it } from 'vitest';
import { formatIntakeError } from './errors';

describe('formatIntakeError', () => {
  it('preserves the API message and field-specific validation details', () => {
    expect(formatIntakeError('Data intake tidak valid.', { nik: 'NIK tidak cocok', address: 'Wajib diisi' }))
      .toBe('Data intake tidak valid. · nik: NIK tidak cocok · address: Wajib diisi');
  });

  it('handles an API response without field_errors', () => {
    expect(formatIntakeError('Pengajuan gagal.')).toBe('Pengajuan gagal.');
  });
});
