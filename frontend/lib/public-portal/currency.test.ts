import { describe, expect, it } from 'vitest';
import { formatRupiah, parseRupiah, terbilang } from './currency';

describe('Rupiah formatting and words', () => {
  it('formats thousands while preserving a numeric payload', () => {
    expect(formatRupiah('1500000')).toBe('Rp 1.500.000');
    expect(parseRupiah('Rp 1.500.000')).toBe('1500000');
  });
  it.each([
    [0, 'Nol Rupiah'],
    [1, 'Satu Rupiah'],
    [100, 'Seratus Rupiah'],
    [105, 'Seratus Lima Rupiah'],
    [120, 'Seratus Dua Puluh Rupiah'],
    [150, 'Seratus Lima Puluh Rupiah'],
    [100000, 'Seratus Ribu Rupiah'],
    [150000, 'Seratus Lima Puluh Ribu Rupiah'],
    [1500000, 'Satu Juta Lima Ratus Ribu Rupiah'],
    [100000000, 'Seratus Juta Rupiah'],
    [160200000, 'Seratus Enam Puluh Juta Dua Ratus Ribu Rupiah'],
    [1000000000, 'Satu Miliar Rupiah'],
    [100000000000, 'Seratus Miliar Rupiah'],
    [1000000000000, 'Satu Triliun Rupiah'],
    [100000000000000, 'Seratus Triliun Rupiah'],
  ] as const)('converts %i accurately with Seratus prefix', (value, expected) => {
    expect(terbilang(value)).toBe(expected);
  });
});
