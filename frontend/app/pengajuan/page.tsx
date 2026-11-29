import Link from 'next/link';

export const metadata = {
    title: 'Pilih Jenis Pengajuan | BAZNAS Kota Tangerang',
  description:
    'Formulir pendaftaran permohonan bantuan mustahik Program 5 Pilar BAZNAS Kota Tangerang.',
};

export default function PengajuanPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6"><section className="mx-auto max-w-4xl"><p className="text-xs font-black uppercase tracking-widest text-emerald-800">Layanan Resmi BAZNAS Kota Tangerang</p><h1 className="mt-3 text-3xl font-black text-slate-950">Pilih jenis permohonan</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">Pilih jalur pengajuan yang sesuai dengan pemohon.</p><div className="mt-8 grid gap-5 sm:grid-cols-2"><Link href="/pengajuan/individu" className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"><span className="text-xs font-black uppercase tracking-wider text-emerald-700">Permohonan bantuan</span><h2 className="mt-3 text-xl font-black text-slate-950">Individu / Perorangan</h2><p className="mt-2 text-sm leading-6 text-slate-600">Ajukan bantuan untuk kebutuhan pribadi atau keluarga.</p><span className="mt-5 inline-flex rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white">Mulai pengajuan</span></Link><Link href="/pengajuan/lembaga" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"><span className="text-xs font-black uppercase tracking-wider text-amber-700">Untuk organisasi</span><h2 className="mt-3 text-xl font-black text-slate-950">Lembaga</h2><p className="mt-2 text-sm leading-6 text-slate-600">Informasi jalur permohonan bantuan untuk lembaga.</p><span className="mt-5 inline-flex rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-slate-700">Lihat informasi</span></Link></div></section></main>
  );
}
