import { InstitutionApplicationForm } from '@/components/public-portal/InstitutionApplicationForm';

export const metadata = { title: 'Permohonan Lembaga | BAZNAS Kota Tangerang' };

export default function PengajuanLembagaPage() {
  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 sm:py-12"><div className="mx-auto mb-8 max-w-4xl text-center"><p className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-black uppercase tracking-wider text-emerald-900">Layanan resmi BAZNAS Kota Tangerang</p><p className="mt-3 text-sm text-slate-600">Permohonan bantuan untuk lembaga dan organisasi masyarakat.</p></div><InstitutionApplicationForm /></main>;
}
