import { describe, expect, it } from 'vitest';
import { KECAMATAN, KELURAHAN_BY_KECAMATAN } from './regions';

describe('Kota Tangerang administrative region data', () => {
  it('contains 13 kecamatan and 104 unique kelurahan', () => {
    const all = Object.values(KELURAHAN_BY_KECAMATAN).flat();
    expect(KECAMATAN).toHaveLength(13);
    expect(all).toHaveLength(104);
    expect(new Set(all).size).toBe(104);
  });
  it('keeps each kelurahan under exactly one listed kecamatan', () => {
    expect(KELURAHAN_BY_KECAMATAN.Batuceper).toContain('Poris Gaga Baru');
    expect(KELURAHAN_BY_KECAMATAN.Pinang).toContain('Kunciran Indah');
    expect(KELURAHAN_BY_KECAMATAN.Tangerang).toContain('Tanah Tinggi');
    expect(KELURAHAN_BY_KECAMATAN.Benda).not.toContain('Tanah Tinggi');
  });
});
