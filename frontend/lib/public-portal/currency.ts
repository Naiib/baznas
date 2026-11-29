const words = ['Nol', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan'];

export function formatRupiah(value: string | number): string {
  const digits = String(value).replace(/\D/g, '');
  return digits ? `Rp ${Number(digits).toLocaleString('id-ID')}` : '';
}

export function formatRupiahFull(value: number | string): string {
  const num = typeof value === 'string' ? Number(value.replace(/\D/g, '')) || 0 : value || 0;
  return `Rp ${Math.round(num).toLocaleString('id-ID')}`;
}

export function parseRupiah(value: string): string {
  return value.replace(/\D/g, '');
}

export function terbilang(value: number | string): string {
  const num = typeof value === 'string' ? Number(value.replace(/\D/g, '')) || 0 : value;
  if (!Number.isFinite(num) || num < 0 || num > 999_999_999_999_999) return '';
  const n = Math.floor(num);
  if (n === 0) return 'Nol Rupiah';
  const underThousand = (x: number): string => {
    if (x < 10) return words[x]!;
    if (x < 20) return x === 10 ? 'Sepuluh' : x === 11 ? 'Sebelas' : `${underThousand(x - 10)} Belas`;
    if (x < 100) return `${words[Math.floor(x / 10)]} Puluh${x % 10 ? ` ${underThousand(x % 10)}` : ''}`;
    if (x < 200) return `Seratus${x % 100 ? ` ${underThousand(x % 100)}` : ''}`;
    return `${words[Math.floor(x / 100)]} Ratus${x % 100 ? ` ${underThousand(x % 100)}` : ''}`;
  };
  const scale = (x: number): string => {
    if (x < 1000) return underThousand(x);
    const units = ['', 'Ribu', 'Juta', 'Miliar', 'Triliun'];
    const idx = Math.floor(Math.log10(x) / 3);
    const part = Math.floor(x / 1000 ** idx);
    const lead = idx === 1 && part === 1 ? 'Seribu' : `${scale(part)} ${units[idx]}`;
    const rem = x % 1000 ** idx;
    return `${lead}${rem ? ` ${scale(rem)}` : ''}`;
  };
  return `${scale(n)} Rupiah`;
}
