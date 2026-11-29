import Link from 'next/link';
import { PublicApplicationUpdate } from '@/components/public-portal/PublicApplicationUpdate';

export const metadata = { title: 'Update Data Permohonan | BAZNAS Kota Tangerang' };

export default function UpdatePengajuanPage() {
  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 sm:py-12"><div className="mx-auto max-w-4xl"><Link href="/" className="text-sm font-bold text-emerald-800">← Beranda layanan</Link><header className="mt-6"><p className="text-xs font-black uppercase tracking-widest text-amber-700">Pembaruan berkas</p><h1 className="mt-2 text-3xl font-black text-slate-950">Updating Data Permohonan</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">Cari menggunakan kode registrasi atau NIK. Anda akan melihat status dan daftar berkas yang perlu dilengkapi.</p></header><div className="mt-7"><PublicApplicationUpdate /></div></div></main>;
}
