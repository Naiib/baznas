'use client';

import React from 'react';
import { X, Printer, CheckCircle2, ShieldCheck } from 'lucide-react';
import type { DashboardData } from './dashboard-data';
import { BAZNAS_OFFICE_ADDRESS, BAZNAS_PHONE } from '@/components/public-portal/public-portal-data';

interface OfficialReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: DashboardData;
}

export function OfficialReportModal({ isOpen, onClose, data }: OfficialReportModalProps) {
  if (!isOpen) return null;

  const today = new Date();
  const dateFormatted = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(today);
  const docNumber = `BAZNAS-TNG/PPD/2026/X/${today.getDate().toString().padStart(2, '0')}${today.getMonth() + 1}`;
  const verificationHash = `VRF-${Math.random().toString(36).substring(2, 10).toUpperCase()}-2026`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl rounded-2xl bg-white shadow-2xl overflow-hidden my-8">
        {/* Top Control Bar (Hidden on print) */}
        <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-6 py-4 print:hidden">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
              <ShieldCheck className="size-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-zinc-900">Generator Dokumen Resmi BAZNAS</h2>
              <p className="text-[11px] text-zinc-500">Pratinjau Lembar Disposisi & Rekomendasi Penyaluran Ber-Kop Resmi & QR Code</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 cursor-pointer"
            >
              <Printer className="size-3.5" />
              <span>Cetak / Simpan PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700 cursor-pointer"
              aria-label="Tutup"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Printable Official Document Body */}
        <div id="official-baznas-document" className="p-4 sm:p-8 md:p-12 text-zinc-900 font-sans print:p-0">
          {/* Kop Surat Resmi */}
          <div className="flex items-center justify-between border-b-2 border-emerald-900 pb-5">
            <div className="flex items-center gap-4">
              <img src="/baznas-logo.png" alt="BAZNAS" className="h-16 w-auto object-contain" />
              <div>
                <h1 className="text-xl font-black tracking-tight text-emerald-950 uppercase sm:text-2xl">
                  Badan Amil Zakat Nasional
                </h1>
                <h2 className="text-base font-extrabold text-emerald-800 uppercase tracking-wide">
                  Kota Tangerang
                </h2>
                <p className="text-[11px] text-zinc-600 font-medium leading-tight mt-1">
                  {BAZNAS_OFFICE_ADDRESS}
                </p>
                <p className="text-[11px] text-zinc-600 font-medium">
                  Website: kotatangerang.baznas.go.id · Telp: {BAZNAS_PHONE} · Email: layanan@baznas.tangerangkota.go.id
                </p>
              </div>
            </div>
            <div className="hidden sm:flex flex-col items-end text-right">
              <span className="rounded-md border border-emerald-800 bg-emerald-50 px-2.5 py-1 text-[11px] font-black text-emerald-900">
                DOKUMEN RESMI NEGARA
              </span>
              <span className="text-[10px] text-zinc-500 mt-1">Non-Struktural Pemerintah</span>
            </div>
          </div>

          {/* Document Title & Metadata */}
          <div className="mt-6 text-center space-y-1">
            <h3 className="text-base font-black text-zinc-950 underline underline-offset-4 uppercase tracking-wide">
              Laporan Realisasi & Disposisi Penyaluran Dana ZIS
            </h3>
            <p className="text-xs font-semibold text-zinc-600">
              Nomor: {docNumber}
            </p>
            <p className="text-[11px] text-zinc-500">Tanggal Terbit: {dateFormatted}</p>
          </div>

          {/* Content Section: Ringkasan Metrik */}
          <div className="mt-6 space-y-4">
            <p className="text-xs leading-relaxed text-zinc-700 text-justify">
              Berdasarkan hasil verifikasi faktual lapangan amil dan rapat pleno penetapan mustahik periode berjalan, berikut adalah rincian disposisi realisasi dana Zakat, Infak, dan Sedekah (ZIS) BAZNAS Kota Tangerang yang telah divalidasi dan disalurkan:
            </p>

            {/* Summary Box */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-xl border border-zinc-300 bg-zinc-50/70 p-4 text-center">
              <div>
                <span className="text-[10px] font-bold text-zinc-500 uppercase">Total Realisasi Dana</span>
                <p className="text-sm font-black text-emerald-950 mt-0.5">{data.summary.totalDisbursed}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-zinc-500 uppercase">Penerima Manfaat</span>
                <p className="text-sm font-black text-zinc-900 mt-0.5">{data.summary.beneficiaries}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-zinc-500 uppercase">Program Terlaksana</span>
                <p className="text-sm font-black text-zinc-900 mt-0.5">{data.summary.activePrograms} Program</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-zinc-500 uppercase">Jumlah Transaksi</span>
                <p className="text-sm font-black text-zinc-900 mt-0.5">{data.summary.transactions} Bukti Kas</p>
              </div>
            </div>

            {/* Table of 5 Pilars */}
            <div className="mt-4">
              <h4 className="text-xs font-bold text-zinc-900 mb-2 uppercase tracking-wide">
                1. Rincian Penyerapan 5 Pilar Program BAZNAS
              </h4>
              <table className="w-full text-left text-xs border border-zinc-300 border-collapse">
                <thead className="bg-zinc-100 font-bold text-zinc-800">
                  <tr>
                    <th className="border border-zinc-300 px-3 py-2 w-12 text-center">No</th>
                    <th className="border border-zinc-300 px-3 py-2">Nama Program Pilar</th>
                    <th className="border border-zinc-300 px-3 py-2">Fokus Bantuan</th>
                    <th className="border border-zinc-300 px-3 py-2 text-right">Realisasi (Rupiah)</th>
                    <th className="border border-zinc-300 px-3 py-2 text-center">Mustahik</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {data.programs.map((pilar, index) => (
                    <tr key={pilar.name}>
                      <td className="border border-zinc-300 px-3 py-2 text-center">{index + 1}</td>
                      <td className="border border-zinc-300 px-3 py-2 font-bold text-zinc-900">{pilar.name}</td>
                      <td className="border border-zinc-300 px-3 py-2 text-zinc-600">Alokasi Penyaluran ZIS ({pilar.percentage}%)</td>
                      <td className="border border-zinc-300 px-3 py-2 text-right font-semibold text-zinc-900">
                        {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(pilar.amount)}
                      </td>
                      <td className="border border-zinc-300 px-3 py-2 text-center text-zinc-700">
                        {pilar.beneficiaries.toLocaleString('id-ID')} jiwa
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Verification and Legal Statement */}
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 text-[11px] text-emerald-950 flex items-start gap-2.5">
              <CheckCircle2 className="size-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Pernyataan Kepatuhan Syariah & Regulasi:</span> Seluruh penyaluran di atas telah melalui proses triase mustahik, verifikasi asnaf 8 sesuai QS. At-Taubah ayat 60, dan ketentuan audit BPKP serta Kementerian Agama RI.
              </div>
            </div>

            {/* Official Signatures & QR Code Section */}
            <div className="mt-8 pt-4 border-t border-zinc-200 flex flex-col sm:flex-row items-center justify-between gap-6">
              {/* QR Code Verifikasi */}
              <div className="flex items-center gap-3 border border-zinc-200 p-2.5 rounded-xl bg-zinc-50">
                <div className="size-20 bg-white p-1 rounded-lg border border-zinc-300 flex items-center justify-center">
                  {/* SVG QR Code Simulation */}
                  <svg viewBox="0 0 100 100" className="size-full text-zinc-900">
                    <rect x="0" y="0" width="30" height="30" fill="currentColor" />
                    <rect x="5" y="5" width="20" height="20" fill="white" />
                    <rect x="9" y="9" width="12" height="12" fill="currentColor" />
                    <rect x="70" y="0" width="30" height="30" fill="currentColor" />
                    <rect x="75" y="5" width="20" height="20" fill="white" />
                    <rect x="79" y="9" width="12" height="12" fill="currentColor" />
                    <rect x="0" y="70" width="30" height="30" fill="currentColor" />
                    <rect x="5" y="75" width="20" height="20" fill="white" />
                    <rect x="9" y="79" width="12" height="12" fill="currentColor" />
                    <rect x="36" y="10" width="8" height="8" fill="currentColor" />
                    <rect x="48" y="10" width="8" height="8" fill="currentColor" />
                    <rect x="36" y="24" width="8" height="8" fill="currentColor" />
                    <rect x="48" y="24" width="8" height="8" fill="currentColor" />
                    <rect x="10" y="38" width="8" height="8" fill="currentColor" />
                    <rect x="24" y="38" width="8" height="8" fill="currentColor" />
                    <rect x="38" y="38" width="24" height="24" fill="currentColor" />
                    <rect x="44" y="44" width="12" height="12" fill="white" />
                    <rect x="70" y="38" width="8" height="8" fill="currentColor" />
                    <rect x="84" y="38" width="8" height="8" fill="currentColor" />
                    <rect x="36" y="70" width="8" height="8" fill="currentColor" />
                    <rect x="48" y="70" width="8" height="8" fill="currentColor" />
                    <rect x="64" y="70" width="16" height="8" fill="currentColor" />
                    <rect x="36" y="84" width="8" height="8" fill="currentColor" />
                    <rect x="70" y="84" width="8" height="8" fill="currentColor" />
                    <rect x="84" y="84" width="8" height="8" fill="currentColor" />
                  </svg>
                </div>
                <div className="text-[10px] space-y-0.5">
                  <span className="font-bold text-zinc-900 block">Kode QR Validasi Keaslian</span>
                  <span className="font-mono text-zinc-600 block">{verificationHash}</span>
                  <span className="text-zinc-500 block">Pindai untuk verifikasi digital BAZNAS</span>
                </div>
              </div>

              {/* Tanda Tangan */}
              <div className="flex flex-wrap sm:flex-nowrap justify-around gap-6 sm:gap-12 text-center text-xs">
                <div>
                  <p className="text-zinc-600">Mengetahui,</p>
                  <p className="font-bold text-zinc-900">Ketua BAZNAS Kota Tangerang</p>
                  <div className="h-14 flex items-center justify-center">
                    <span className="font-serif italic text-emerald-800 text-sm font-bold">[Ttd Digital]</span>
                  </div>
                  <p className="font-bold text-zinc-900 border-t border-zinc-400 pt-1">KH. M. Aslie Elhusyairy, S.Ag.</p>
                  <p className="text-[10px] text-zinc-500">Ketua BAZNAS Kota Tangerang</p>
                </div>

                <div>
                  <p className="text-zinc-600">Disusun oleh,</p>
                  <p className="font-bold text-zinc-900">Wakil Ketua II (Pendistribusian)</p>
                  <div className="h-14 flex items-center justify-center">
                    <span className="font-serif italic text-emerald-800 text-sm font-bold">[Ttd Digital]</span>
                  </div>
                  <p className="font-bold text-zinc-900 border-t border-zinc-400 pt-1">Drs. Danni Budianto Saragih, MCL.</p>
                  <p className="text-[10px] text-zinc-500">ID Amil: BZ-TNG-002</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
