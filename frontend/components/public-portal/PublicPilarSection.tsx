'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  GraduationCap,
  HeartPulse,
  BriefcaseBusiness,
  House,
  HandHeart,
  Wallet,
  ReceiptText,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  X,
  ListCheck,
} from 'lucide-react';

type RequirementGroup = { heading?: string; items: string[] };
type Service = {
  name: string;
  description: string;
  icon: typeof GraduationCap;
  requirements: RequirementGroup[];
};

const COMMON = [
  'KTP dan KK (domisili Kota Tangerang)',
  'Surat keterangan asli dari kelurahan untuk permohonan bantuan terkait',
  'Form rekomendasi UPZ kecamatan',
  'Form permohonan bantuan mustahik dari BAZNAS',
] as const;

const SERVICES: Service[] = [
  {
    name: 'Bantuan Kesehatan',
    description: 'Persyaratan bantuan biaya kesehatan dan kebutuhan alat kesehatan.',
    icon: HeartPulse,
    requirements: [{ items: [
      COMMON[0], 'Surat keterangan asli kelurahan untuk biaya kesehatan', COMMON[2], COMMON[3],
      'Resume medis dan rincian biaya pengobatan', 'Rincian biaya atau price list alat kesehatan',
      'Fotokopi BPJS Kesehatan', 'Rincian tunggakan BPJS Kesehatan',
    ] }],
  },
  {
    name: 'Bantuan Pendidikan',
    description: 'Persyaratan dibedakan untuk jenjang SD hingga SMA/tebus ijazah dan pendidikan S1.',
    icon: GraduationCap,
    requirements: [
      { heading: 'SD / SMP / SMA / Tebus Ijazah', items: [
        COMMON[0], 'Surat keterangan asli kelurahan untuk biaya pendidikan', COMMON[2], COMMON[3],
        'Fotokopi kartu pelajar', 'Surat keterangan aktif sekolah',
        'Surat keterangan lulus khusus pengambilan ijazah',
        'Rincian tunggakan berkop sekolah, distempel, dan ditandatangani pihak sekolah',
        'Nomor rekening sekolah',
      ] },
      { heading: 'S1', items: [
        COMMON[0], 'Surat keterangan asli kelurahan untuk biaya kuliah', COMMON[2], COMMON[3],
        'Fotokopi kartu pelajar', 'Surat keterangan aktif dari kampus',
        'Rincian tunggakan dari kampus',
      ] },
    ],
  },
  {
    name: 'Bantuan Biaya Hidup',
    description: 'Bantuan biaya hidup dengan persyaratan administrasi dan rekening pemohon.',
    icon: Wallet,
    requirements: [{ items: [
      COMMON[0], 'Surat keterangan asli kelurahan untuk biaya hidup', COMMON[2], COMMON[3],
      'Nomor rekening pemohon',
    ] }],
  },
  {
    name: 'Bantuan Modal Usaha',
    description: 'Persyaratan bantuan modal usaha, bukti kegiatan usaha, dan catatan pendapatan.',
    icon: BriefcaseBusiness,
    requirements: [{ items: [
      COMMON[0], 'Surat keterangan asli kelurahan untuk bantuan modal usaha', COMMON[2], COMMON[3],
      'Surat izin usaha dari kelurahan', 'Foto dokumentasi bukti usaha', 'Rincian biaya modal usaha',
      'Laporan pendapatan harian satu bulan terakhir', 'Tidak memiliki hutang riba (bank keliling)',
    ] }],
  },
  {
    name: 'Bantuan Bedah Rumah',
    description: 'Persyaratan bantuan bedah rumah, bukti kepemilikan, kondisi rumah, dan RAB.',
    icon: House,
    requirements: [{ items: [
      COMMON[0], 'Surat keterangan asli kelurahan untuk bantuan bedah rumah', COMMON[2], COMMON[3],
      'Rekomendasi Perkim', 'Fotokopi sertifikat kepemilikan rumah',
      'Fotokopi bukti pembayaran PBB terakhir', 'Foto kondisi rumah terkini',
      'Rencana Anggaran Biaya (RAB)',
    ] }],
  },
  {
    name: 'Bantuan Kemanusiaan',
    description: 'Persyaratan bantuan kemanusiaan beserta dokumen kondisi rumah dan RAB yang tercantum.',
    icon: HandHeart,
    requirements: [{ items: [
      COMMON[0], 'Surat keterangan asli kelurahan untuk bantuan kemanusiaan', COMMON[2], COMMON[3],
      'Fotokopi sertifikat kepemilikan rumah', 'Fotokopi bukti pembayaran PBB terakhir',
      'Foto kondisi rumah terkini', 'Rencana Anggaran Biaya (RAB)',
    ] }],
  },
  {
    name: 'Bantuan Hutang Piutang (Kontrakan dan PDAM)',
    description: 'Persyaratan bantuan hutang piutang untuk kontrakan dan PDAM, termasuk bukti pinjaman dan saksi.',
    icon: ReceiptText,
    requirements: [{ items: [
      COMMON[0], 'Surat keterangan asli kelurahan untuk bantuan biaya hutang piutang', COMMON[2], COMMON[3],
      'Fotokopi KTP dan KK pemberi hutang',
      'Bukti atau surat pemberi hutang dan penghutang bermeterai Rp10.000 sebagai tanda terima pinjaman',
      'Saksi 1: Ketua RT setempat, dilengkapi fotokopi KTP dan stempel basah RT',
      'Saksi 2: Tokoh ulama setempat, dilengkapi fotokopi KTP',
      'Fotokopi bukti pembayaran hutang', 'Nomor rekening pemberi hutang',
    ] }],
  },
];

export function PublicPilarSection() {
  const [activeService, setActiveService] = useState<Service | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!activeService) return;
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveService(null);
      } else if (event.key === 'Tab') {
        const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
        const focusable = dialog?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex="0"]');
        if (!focusable?.length) return;
        const first = focusable.item(0);
        const last = focusable.item(focusable.length - 1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault(); last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault(); first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previouslyFocusedRef.current?.focus();
    };
  }, [activeService]);

  return (
    <section className="border-t border-slate-200/90 pt-12 sm:pt-14" aria-labelledby="services-title">
      <div className="mx-auto mb-10 max-w-2xl space-y-2 text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-100/80 px-3 py-1 text-xs font-bold text-emerald-950">
          <Sparkles aria-hidden="true" className="size-3.5 text-emerald-800" />
          <span>Layanan Bantuan Mustahik</span>
        </div>
        <h2 id="services-title" className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
          7 Layanan BAZNAS Kota Tangerang
        </h2>
        <p className="text-sm font-medium text-slate-600">
          Pilih layanan untuk melihat ringkasan dan persyaratan lengkap sesuai jenis bantuan.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {SERVICES.map((service, index) => {
          const Icon = service.icon;
          return (
            <article key={service.name} className="flex min-w-0 flex-col rounded-2xl border-2 border-slate-200 bg-white p-5 shadow-xs transition-colors hover:border-emerald-500 hover:bg-emerald-50/10">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-50 text-emerald-800">
                  <Icon aria-hidden="true" className="size-5" />
                </div>
                <span className="rounded-md border border-emerald-200 bg-emerald-100/70 px-2 py-0.5 text-[11px] font-black tracking-wider text-emerald-800">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>
              <h3 className="break-words text-base font-black text-slate-950">{service.name}</h3>
              <p className="mt-2 flex-1 text-sm font-medium leading-relaxed text-slate-600">{service.description}</p>
              <button
                type="button"
                onClick={() => setActiveService(service)}
                className="mt-5 flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-sm font-bold text-slate-800 transition-colors hover:border-emerald-700 hover:bg-emerald-700 hover:text-white"
                aria-label={`Lihat persyaratan ${service.name}`}
              >
                <span>Lihat persyaratan</span><ArrowRight aria-hidden="true" className="size-4 shrink-0" />
              </button>
            </article>
          );
        })}
      </div>

      {activeService && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-4"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setActiveService(null); }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-dialog-title"
            aria-describedby="service-dialog-description"
            className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-2xl sm:p-7"
          >
            <div className="sticky top-0 z-10 -mx-5 -mt-5 mb-5 flex items-start justify-between gap-4 border-b border-slate-100 bg-white p-5 sm:-mx-7 sm:-mt-7 sm:p-7">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white">
                  {React.createElement(activeService.icon, { 'aria-hidden': true, className: 'size-5' })}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Layanan BAZNAS Kota Tangerang</p>
                  <h3 id="service-dialog-title" className="break-words text-lg font-black leading-tight text-slate-950 sm:text-2xl">{activeService.name}</h3>
                </div>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setActiveService(null)}
                className="flex size-10 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100"
                aria-label="Tutup persyaratan"
              ><X aria-hidden="true" className="size-5" /></button>
            </div>
            <p id="service-dialog-description" className="mb-5 text-sm leading-relaxed text-slate-600">{activeService.description}</p>
            <div className="space-y-5">
              {activeService.requirements.map((group, groupIndex) => (
                <section key={group.heading ?? groupIndex} aria-label={group.heading ?? 'Persyaratan'}>
                  {group.heading && <h4 className="mb-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-black text-emerald-950">{group.heading}</h4>}
                  <ul className="space-y-2">
                    {group.items.map((requirement) => (
                      <li key={requirement} className="flex min-w-0 items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-800">
                        <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-emerald-700" />
                        <span className="min-w-0 break-words">{requirement}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <div className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
              <ListCheck aria-hidden="true" className="size-4 shrink-0 text-emerald-700" />
              <span>Siapkan seluruh dokumen yang tercantum untuk jenis layanan ini.</span>
            </div>
            <button type="button" onClick={() => setActiveService(null)} className="mt-5 w-full rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-800">Tutup detail</button>
          </section>
        </div>
      )}
    </section>
  );
}
