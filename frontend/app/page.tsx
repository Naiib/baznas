import {
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  MapPin,
} from 'lucide-react';
import { PublicActionCards } from '@/components/public-portal/PublicActionCards';
import { PublicPilarSection } from '@/components/public-portal/PublicPilarSection';
import { PublicFaqSection } from '@/components/public-portal/PublicFaqSection';
import { PublicHelpdeskSection } from '@/components/public-portal/PublicHelpdeskSection';
import { BAZNAS_OFFICE_ADDRESS } from '@/components/public-portal/public-portal-data';

export const metadata = {
  title: 'Portal Publik Mustahik - BAZNAS Kota Tangerang',
  description:
    'Layanan resmi pengajuan permohonan bantuan mustahik dan pelacakan status ZIS Badan Amil Zakat Nasional Kota Tangerang.',
};

export default function PublicPortalPage() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans flex flex-col justify-between text-slate-800 selection:bg-emerald-600 selection:text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/90 bg-white/95 backdrop-blur-md shadow-xs">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3.5">
            <div className="size-11 shrink-0 overflow-hidden rounded-xl bg-white border border-slate-200 p-1 flex items-center justify-center shadow-xs">
              <img
                src="/baznas-logo.png"
                alt="BAZNAS Kota Tangerang"
                className="size-full object-contain"
              />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-base font-black tracking-tight text-emerald-950">
                BAZNAS
              </span>
              <span className="text-[11px] font-extrabold text-emerald-700 tracking-wider uppercase">
                Kota Tangerang
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/login"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-800 text-xs font-bold text-white hover:bg-emerald-900 shadow-xs hover:shadow-md transition-all duration-200"
            >
              <span>Portal Amil SIM</span>
              <ArrowRight className="size-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Hero & Main Content Section */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16 space-y-16">
        {/* Intro */}
        <div className="mx-auto max-w-4xl space-y-5 text-center">
          <div className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-emerald-300 bg-emerald-100/90 px-4 py-1.5 text-xs font-black text-emerald-950 shadow-xs">
            <ShieldCheck className="size-4 text-emerald-800 shrink-0" />
            <span>Lembaga Pemerintah Nonstruktural Pengelola ZIS Kota Tangerang</span>
          </div>

          <h1 className="text-3xl font-black leading-tight tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
            Layanan Bantuan Mustahik & Transparansi Penyaluran ZIS
          </h1>

          <p className="mx-auto max-w-3xl text-sm leading-relaxed text-slate-700 font-medium sm:text-base">
            Cek status permohonan bantuan secara mandiri menggunakan NIK atau ajukan permohonan bantuan Program 5 Pilar BAZNAS Kota Tangerang secara cepat, transparan, dan akuntabel.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs font-bold text-slate-800">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-300 shadow-xs hover:border-emerald-500 hover:text-emerald-900 transition-colors">
              <CheckCircle2 className="size-4 text-emerald-700" /> Layanan 100% Bebas Biaya
            </span>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-300 shadow-xs hover:border-emerald-500 hover:text-emerald-900 transition-colors">
              <CheckCircle2 className="size-4 text-emerald-700" /> Tracking Mandiri Berbasis NIK
            </span>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-300 shadow-xs hover:border-emerald-500 hover:text-emerald-900 transition-colors">
              <CheckCircle2 className="size-4 text-emerald-700" /> Penyaluran Tepat Sasaran
            </span>
          </div>
        </div>

        {/* 1. Quick Action Cards: Cek Pengajuan, Permohonan Bantuan, Persyaratan Pengajuan */}
        <PublicActionCards />

        {/* 2. 5 Pilar Program BAZNAS (dengan Detail Program & Contoh Bantuan, tanpa asnaf & tanpa syarat) */}
        <PublicPilarSection />

        {/* 3 & 4. Grid Terpadu FAQ & Pusat Bantuan Resmi BAZNAS */}
        <div className="grid grid-cols-1 items-stretch gap-5 border-t border-slate-200/90 pt-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.9fr)] lg:gap-6">
          <PublicFaqSection />
          <PublicHelpdeskSection />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 text-xs text-slate-600 mt-12">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-center sm:text-left sm:flex-row">
          <div className="flex items-center gap-3">
            <img src="/baznas-logo.png" alt="Logo resmi BAZNAS" className="size-12 shrink-0 object-contain" />
            <div className="space-y-1">
              <p className="font-black text-slate-800">
                Badan Amil Zakat Nasional (BAZNAS) Kota Tangerang
              </p>
              <p className="flex items-center justify-center gap-1.5 text-slate-700 font-medium sm:justify-start">
                <MapPin className="size-3.5 text-emerald-700" />
                {BAZNAS_OFFICE_ADDRESS}
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:items-end gap-1 text-[11px] text-slate-600 font-medium">
            <p className="flex items-center gap-1.5 justify-center sm:justify-end">
              <Clock className="size-3.5 text-emerald-700" /> Jam Operasional: Senin – Jumat, 08.00 – 16.00 WIB
            </p>
            <p>© 2026 BAZNAS Kota Tangerang. Seluruh hak cipta dilindungi.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
