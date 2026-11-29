'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  FileSearch,
  UserPlus,
  ClipboardList,
  ArrowRight,
  Sparkles,
  X,
  CheckCircle2,
  FileText,
  AlertCircle,
  Building2,
  Phone,
  MapPin,
  ChevronRight,
  UserCheck,
} from 'lucide-react';
import {
  BAZNAS_SERVICES,
  BAZNAS_BANTEN_NETWORK,
  type BaznasServiceItem,
} from './public-portal-data';

export function PublicActionCards() {
  const [isRequirementsOpen, setIsRequirementsOpen] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string>('kesehatan');
  const [showBantenNetwork, setShowBantenNetwork] = useState(false);

  const selectedService: BaznasServiceItem =
    BAZNAS_SERVICES.find((s) => s.id === selectedServiceId) ?? BAZNAS_SERVICES[0]!;

  return (
    <>
      {/* 3 Quick Action Cards: Cek Pengajuan, Permohonan Bantuan, Persyaratan Pengajuan */}
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 text-left sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
        {/* Card 1: Cek Status Pengajuan */}
        <Link
          href="/cek-pengajuan"
          className="group relative flex min-h-60 sm:min-h-72 flex-col justify-between overflow-hidden rounded-3xl border-2 border-slate-200/90 bg-white p-5 sm:p-7 shadow-sm transition-colors duration-200 hover:border-emerald-500 hover:bg-emerald-50/10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 motion-reduce:transition-none"
        >
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-emerald-600 to-teal-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/0 via-transparent to-emerald-50/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

          <div className="relative space-y-4">
            <div className="flex items-center justify-between">
              <div className="size-14 rounded-2xl bg-emerald-50 text-emerald-800 border-2 border-emerald-200 flex items-center justify-center font-bold shadow-xs group-hover:bg-emerald-700 group-hover:text-white group-hover:border-emerald-700 transition-colors duration-200 motion-reduce:transition-none">
                <FileSearch className="size-7" />
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100/80 border border-emerald-300 text-emerald-900 text-[11px] font-black tracking-wide uppercase shadow-xs">
                <Sparkles className="size-3 text-emerald-700" />
                Verifikasi Cepat
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-950 group-hover:text-emerald-950 transition-colors">
              Cek Status Pengajuan
            </h2>
            <p className="text-sm text-slate-600 font-medium leading-relaxed">
              Lacak perkembangan verifikasi berkas, jadwal survei faktual lapangan, dan status pencairan bantuan secara transparan dengan NIK KTP Anda.
            </p>
          </div>

          <div className="relative pt-5 mt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-black text-emerald-800 group-hover:text-emerald-950 transition-colors">
              Cek status pengajuan
            </span>
            <div className="size-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-700 group-hover:text-white group-hover:border-emerald-700 group-hover:shadow-md group-hover:translate-x-1 transition-all duration-300">
              <ArrowRight className="size-5" />
            </div>
          </div>
        </Link>

        {/* Card 2: Permohonan Bantuan */}
        <Link
          href="/pengajuan"
          className="group relative flex min-h-60 sm:min-h-72 flex-col justify-between overflow-hidden rounded-3xl border-2 border-slate-200/90 bg-white p-5 sm:p-7 shadow-sm transition-colors duration-200 hover:border-emerald-500 hover:bg-emerald-50/10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-amber-700 focus-visible:ring-offset-2 motion-reduce:transition-none"
        >
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-amber-500 to-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="absolute inset-0 bg-gradient-to-br from-amber-50/0 via-transparent to-amber-50/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

          <div className="relative space-y-4">
            <div className="flex items-center justify-between">
              <div className="size-14 rounded-2xl bg-amber-50 text-amber-800 border-2 border-amber-200 flex items-center justify-center font-bold shadow-xs group-hover:bg-emerald-700 group-hover:text-white group-hover:border-emerald-700 transition-colors duration-200 motion-reduce:transition-none">
                <UserPlus className="size-7" />
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100/80 border border-amber-300 text-amber-950 text-[11px] font-black tracking-wide uppercase shadow-xs">
                <Sparkles className="size-3 text-amber-700" />
                Formulir Mandiri
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-950 group-hover:text-amber-950 transition-colors">
              Permohonan Bantuan
            </h2>
            <p className="text-sm text-slate-600 font-medium leading-relaxed">
              Ajukan permohonan bantuan biaya pendidikan sekolah/kuliah, pengobatan kesehatan darurat, modal kerja UMKM, dan santunan sosial terpadu.
            </p>
          </div>

          <div className="relative pt-5 mt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-black text-amber-900 group-hover:text-amber-950 transition-colors">
              Ajukan bantuan
            </span>
            <div className="size-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white group-hover:border-amber-600 group-hover:shadow-md group-hover:translate-x-1 transition-all duration-300">
              <ArrowRight className="size-5" />
            </div>
          </div>
        </Link>

        {/* Card 3: Card Persyaratan di samping Permohonan Bantuan */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setIsRequirementsOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsRequirementsOpen(true);
            }
          }}
          className="group relative flex min-h-60 sm:min-h-72 flex-col justify-between overflow-hidden rounded-3xl border-2 border-slate-200/90 bg-white p-5 sm:p-7 shadow-sm transition-colors duration-200 hover:border-emerald-500 hover:bg-emerald-50/10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-blue-700 focus-visible:ring-offset-2 cursor-pointer motion-reduce:transition-none sm:col-span-2 lg:col-span-1"
        >
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50/0 via-transparent to-blue-50/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

          <div className="relative space-y-4">
            <div className="flex items-center justify-between">
              <div className="size-14 rounded-2xl bg-blue-50 text-blue-800 border-2 border-blue-200 flex items-center justify-center font-bold shadow-xs group-hover:bg-emerald-700 group-hover:text-white group-hover:border-emerald-700 transition-colors duration-200 motion-reduce:transition-none">
                <ClipboardList className="size-7" />
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-100/80 border border-blue-300 text-blue-900 text-[11px] font-black tracking-wide uppercase shadow-xs">
                <FileText className="size-3 text-blue-700" />
                Dokumen Wajib
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-950 group-hover:text-blue-950 transition-colors">
              Persyaratan Pengajuan
            </h2>
            <p className="text-sm text-slate-600 font-medium leading-relaxed">
              Panduan lengkap berkas wajib mustahik (KTP, KK, SKTM Kelurahan, dan berkas program) agar proses verifikasi dan survei berjalan lancar.
            </p>
          </div>

          <div className="relative pt-5 mt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-black text-blue-800 group-hover:text-blue-950 transition-colors">
              Lihat persyaratan lengkap
            </span>
            <div className="size-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center group-hover:bg-blue-700 group-hover:text-white group-hover:border-blue-700 group-hover:shadow-md group-hover:translate-x-1 transition-all duration-300">
              <ArrowRight className="size-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Banner / Card: Updating Berkas Permohonan */}
      <div className="mx-auto w-full max-w-6xl mt-6 rounded-3xl border-2 border-emerald-200/90 bg-gradient-to-r from-emerald-50/80 via-teal-50/40 to-white p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="size-12 rounded-2xl bg-emerald-700 text-white flex items-center justify-center font-bold shadow-xs shrink-0">
            <ClipboardList className="size-6" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-black uppercase tracking-wider mb-1">
              <Sparkles className="size-3 text-emerald-700" />
              Kelengkapan Dokumen Susulan
            </div>
            <h3 className="text-base font-black text-slate-950">
              Sudah Pernah Mendaftar &amp; Diminta Melengkapi Berkas?
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 font-medium">
              Gunakan fitur pembaruan berkas untuk mengunggah dokumen yang masih kurang tanpa perlu mengisi ulang formulir dari awal.
            </p>
          </div>
        </div>
        <Link
          href="/update-pengajuan"
          className="whitespace-nowrap inline-flex items-center gap-2 rounded-2xl bg-emerald-800 hover:bg-emerald-900 text-white px-5 py-3 text-xs sm:text-sm font-bold shadow-xs transition hover:shadow-md shrink-0"
        >
          <span>Lengkapi Berkas Sekarang</span>
          <ArrowRight className="size-4" />
        </Link>
      </div>

      {/* Modal Detail Persyaratan Pengajuan (7 Layanan BAZNAS Kota Tangerang & Se-Banten) */}
      {isRequirementsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="requirements-modal-title"
          onClick={() => setIsRequirementsOpen(false)}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border-2 border-slate-200 bg-white p-6 sm:p-8 shadow-2xl space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3.5">
                <div className="size-12 rounded-2xl bg-blue-700 text-white flex items-center justify-center font-bold shadow-sm shrink-0">
                  <ClipboardList className="size-6" />
                </div>
                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-blue-700">
                    Standar Layanan Resmi BAZNAS Kota Tangerang
                  </span>
                  <h3 id="requirements-modal-title" className="text-xl sm:text-2xl font-black text-slate-950">
                    Persyaratan Pengajuan Bantuan
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRequirementsOpen(false)}
                className="size-9 rounded-full border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-800 flex items-center justify-center cursor-pointer transition-colors"
                aria-label="Tutup jendela persyaratan"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Bagian 1: Syarat Umum Wajib (Domisili Kota Tangerang) */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="size-6 rounded-full bg-blue-100 text-blue-800 text-xs font-black flex items-center justify-center">
                  1
                </span>
                <h4 className="text-sm font-black uppercase tracking-wider text-slate-950">
                  Dokumen Persyaratan Umum (Wajib Ada)
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  'Fotokopi KTP Pemohon (Warga Kota Tangerang)',
                  'Fotokopi Kartu Keluarga (KK) Kota Tangerang',
                  'Surat Keterangan (ASLI) Kelurahan (Permohonan Bantuan)',
                  'Form Rekomendasi UPZ Kecamatan',
                  'Form Permohonan Bantuan Mustahik (Dari BAZNAS)',
                  'Foto Rumah / Kondisi Tempat Tinggal Mustahik',
                  'Nomor Kontak / WhatsApp Aktif untuk Konfirmasi Survei',
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2.5 rounded-xl bg-slate-50 border border-slate-200/90 p-3 text-xs font-semibold text-slate-800"
                  >
                    <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bagian 2: 7 Program Layanan BAZNAS Kota Tangerang (Sesuai LAYANAN.xlsx) */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="size-6 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black flex items-center justify-center">
                    2
                  </span>
                  <h4 className="text-sm font-black uppercase tracking-wider text-slate-950">
                    7 Layanan BAZNAS Kota Tangerang &amp; Persyaratan Khusus
                  </h4>
                </div>
                <span className="text-[11px] font-bold text-slate-500">
                  Pilih layanan untuk melihat detail
                </span>
              </div>

              {/* Service Tabs */}
              <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none">
                {BAZNAS_SERVICES.map((srv) => {
                  const isActive = srv.id === selectedServiceId;
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => setSelectedServiceId(srv.id)}
                      className={`whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                        isActive
                          ? 'bg-emerald-700 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-950'
                      }`}
                    >
                      <span>{srv.no}. {srv.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Service Card Box */}
              <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/30 p-4 sm:p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-200/60 pb-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-900 mb-1">
                      {selectedService.pilar}
                    </span>
                    <h5 className="text-base font-black text-slate-950">
                      {selectedService.no}.0 {selectedService.name}
                    </h5>
                  </div>
                  {selectedService.pic && (
                    <div className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-950 shadow-2xs self-start sm:self-auto">
                      <UserCheck className="size-3.5 text-emerald-700" />
                      <span>PIC: <strong className="text-emerald-800">{selectedService.pic}</strong></span>
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-700 font-medium leading-relaxed">
                  {selectedService.summary}
                </p>

                {/* Specific Requirements for this service */}
                <div className="space-y-3 pt-1">
                  <span className="text-[11px] font-black uppercase tracking-wider text-emerald-950 block">
                    Persyaratan Tambahan / Dokumen Khusus:
                  </span>
                  {selectedService.specificRequirements.map((grp, gIdx) => (
                    <div key={gIdx} className="space-y-2">
                      {grp.category && (
                        <span className="text-xs font-bold text-slate-800 underline decoration-emerald-500 underline-offset-4 block">
                          {grp.category}:
                        </span>
                      )}
                      <div className="space-y-1.5">
                        {grp.items.map((it, idx) => (
                          <div
                            key={idx}
                            className="flex items-start gap-2.5 rounded-xl bg-white border border-emerald-200/80 p-2.5 text-xs font-medium text-slate-800 shadow-2xs"
                          >
                            <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span className="leading-relaxed">{it}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Ringkasan Ringkas Dokumen Pendukung Berdasarkan Program */}
              <div className="space-y-2 text-xs pt-1">
                <h5 className="text-[11px] font-black uppercase tracking-wider text-slate-900">
                  Dokumen Pendukung Berdasarkan Program
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1">
                    <span className="font-black text-emerald-900 block">Pendidikan / Cerdas:</span>
                    <p className="text-slate-600 font-medium">Surat keterangan aktif sekolah/kuliah, surat rincian tunggakan SPP/UKT resmi, atau tanda bukti penahanan ijazah (PIC: AIDA).</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1">
                    <span className="font-black text-rose-900 block">Kesehatan / Sehat:</span>
                    <p className="text-slate-600 font-medium">Resume medis dokter, rincian biaya pengobatan/operasi dari RS, kartu &amp; tunggakan BPJS, atau rincian harga alat medis (PIC: AZHARI).</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1">
                    <span className="font-black text-amber-900 block">Ekonomi / Makmur (UMKM):</span>
                    <p className="text-slate-600 font-medium">Surat Izin Usaha Kelurahan (SKU), foto bukti usaha, rincian biaya modal, laporan harian 1 bulan, dan bebas hutang riba (PIC: HAIDAR).</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1">
                    <span className="font-black text-indigo-900 block">Kemanusiaan / Peduli &amp; Takwa:</span>
                    <p className="text-slate-600 font-medium">Biaya Hidup (rekening pribadi, PIC: WELLY), Bedah Rumah (rekomendasi Perkim, PBB, sertifikat, RAB, PIC: WELLY), serta Hutang Piutang kontrakan/PDAM dengan saksi RT &amp; Tokoh Ulama.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Bagian 3: Layanan BAZNAS Se-Banten */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="size-4 text-emerald-700" />
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                    Layanan BAZNAS Se-Banten (Jaringan Kantor BAZNAS)
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBantenNetwork(!showBantenNetwork)}
                  className="text-xs font-bold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 cursor-pointer"
                >
                  <span>{showBantenNetwork ? 'Sembunyikan' : 'Lihat Kontak Seluruh Banten'}</span>
                  <ChevronRight className={`size-3.5 transition-transform ${showBantenNetwork ? 'rotate-90' : ''}`} />
                </button>
              </div>

              {showBantenNetwork && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                  {BAZNAS_BANTEN_NETWORK.map((office, oIdx) => (
                    <div
                      key={oIdx}
                      className={`p-3 rounded-xl border text-xs space-y-1 ${
                        office.isKotaTangerang
                          ? 'border-emerald-400 bg-emerald-50/80 shadow-2xs'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-black text-slate-950">
                          {office.name}
                        </span>
                        {office.isKotaTangerang && (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-700 text-white">
                            Lokasi Ini
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 flex items-start gap-1">
                        <MapPin className="size-3 shrink-0 text-slate-400 mt-0.5" />
                        <span>{office.address}</span>
                      </p>
                      <p className="text-[11px] text-slate-700 font-semibold flex items-center gap-1">
                        <Phone className="size-3 shrink-0 text-emerald-700" />
                        <span>{office.phone}</span>
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Layanan Bebas Biaya Notice */}
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
              <AlertCircle className="size-5 text-amber-800 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-950 leading-relaxed font-medium">
                <span className="font-bold">Layanan 100% Gratis: </span>
                Seluruh pendaftaran berkas dan survei lapangan BAZNAS Kota Tangerang tidak dipungut biaya apa pun. Jangan memberikan imbalan kepada pihak mana pun.
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <Link
                href="/pengajuan"
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 text-sm font-bold text-white hover:bg-emerald-800 shadow-md shadow-emerald-950/10 transition-all cursor-pointer"
                onClick={() => setIsRequirementsOpen(false)}
              >
                <span>Ajukan Permohonan Bantuan</span>
                <ArrowRight className="size-4" />
              </Link>
              <button
                type="button"
                onClick={() => setIsRequirementsOpen(false)}
                className="px-6 py-3 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
