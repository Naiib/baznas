import { describe, expect, it } from 'vitest';
import { PENYALURAN_NAV_ITEMS } from './penyaluran-nav';

describe('penyaluran navigation information architecture', () => {
  it('keeps exactly the three primary amil destinations', () => {
    expect(PENYALURAN_NAV_ITEMS.map((item) => item.label)).toEqual([
      'Beranda', 'Data Mustahik', 'Data Penyaluran',
    ]);
    expect(PENYALURAN_NAV_ITEMS).toHaveLength(3);
    expect(PENYALURAN_NAV_ITEMS.every((item) => item.href && !item.children)).toBe(true);
  });
});
