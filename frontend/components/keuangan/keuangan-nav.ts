export interface NavItem {
  name: string;
  href: string;
  exact?: boolean;
}

export const KEUANGAN_NAV_ITEMS: NavItem[] = [
  { name: 'Dashboard Keuangan', href: '/keuangan', exact: true },
  { name: 'Buku Kas & Ledger', href: '/keuangan/ledger' },
  { name: 'Alokasi Dana', href: '/keuangan/alokasi' },
  { name: 'Verifikasi Pencairan PPD', href: '/keuangan/pencairan' },
  { name: 'Laporan Keuangan', href: '/keuangan/laporan' },
];
