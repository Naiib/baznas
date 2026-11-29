'use client';

import { useState } from 'react';
import {
  X,
  Shield,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Users,
  Landmark,
  FileCheck2,
  Eye,
  Lock,
  ChevronRight,
  Info,
} from 'lucide-react';
import { getAccountLevelDetails, type AccountLevelDetails } from './access';
import type { CurrentUser } from '@/lib/api/types';

interface AccountLevelGuideModalProps {
  currentUser?: CurrentUser | null;
  onClose: () => void;
}

const ALL_LEVELS: { id: string; num: number; label: string; desc: string; roleExample: string }[] = [
  { id: 'staff', num: 1, label: 'Level 1: Staff', desc: 'Input data & tugas operasional', roleExample: 'Staff Penerimaan, Staff Penyaluran, Staff Keuangan' },
  { id: 'pic', num: 2, label: 'Level 2: PIC', desc: 'Pemeriksaan & koordinasi teknis', roleExample: 'PIC Penerimaan, PIC Penyaluran, PIC Kas & Pencairan' },
  { id: 'manager', num: 3, label: 'Level 3: Manager', desc: 'Pengelolaan & persetujuan berjenjang', roleExample: 'Waka I Pengumpulan, Waka II Penyaluran, Waka III Keuangan' },
  { id: 'pelaksana', num: 4, label: 'Level 4: Pelaksana (Surveyor)', desc: 'Asesmen lapangan & Had Kifayah', roleExample: 'Pelaksana Pendistribusian & Asesmen Lapangan' },
  { id: 'audit', num: 4, label: 'Level 4: Audit (SPI)', desc: 'Inspeksi kepatuhan & audit log (Read-Only)', roleExample: 'Auditor Internal Satuan Pengawas Internal (SPI)' },
  { id: 'pimpinan', num: 5, label: 'Level 5: Pimpinan', desc: 'Eksekutif strategis & proteksi PII', roleExample: 'Ketua BAZNAS, Wakil Ketua Eksekutif' },
  { id: 'super_admin', num: 6, label: 'Level 6: Super Admin', desc: 'Akses penuh seluruh modul sistem', roleExample: 'Super Administrator SIM BAZNAS' },
];

export function AccountLevelGuideModal({ currentUser, onClose }: AccountLevelGuideModalProps) {
  const currentDetails = getAccountLevelDetails(currentUser?.level, currentUser?.role, currentUser?.division);
  
  // Default selected level matches the current user's level
  const defaultSelected = ALL_LEVELS.find((l) => l.num === currentDetails.levelNumber) || ALL_LEVELS[0];
  const [selectedLevelId, setSelectedLevelId] = useState<string>(
    currentUser?.level === 'audit' || (currentUser?.role as string) === 'audit'
      ? 'audit'
      : currentDetails.levelCode || defaultSelected?.id || 'staff'
  );

  const selectedDetails: AccountLevelDetails = getAccountLevelDetails(
    selectedLevelId,
    selectedLevelId === 'pelaksana' ? 'surveyor' : selectedLevelId,
    selectedLevelId === 'audit' ? 'Audit & Pengawasan' : undefined
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5"
    >
      <div className="flex h-[92vh] max-h-[860px] w-full max-w-5xl flex-col rounded-3xl border border-zinc-200 bg-white shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 bg-gradient-to-r from-emerald-900 to-teal-900 px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-emerald-200 border border-white/20">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <h2 id="modal-title" className="text-base font-black tracking-tight text-white">
                Sistem 6 Tingkatan Akun &amp; Matriks Hak Akses
              </h2>
              <p className="text-[11px] font-medium text-emerald-200/90">
                Standar Tata Kelola &amp; Otorisasi SIM BAZNAS Kota Tangerang (Hasil Rapat 8 November 2026)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan"
            className="flex size-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Current User Level Alert Banner */}
        {currentUser && (
          <div className="border-b border-emerald-100 bg-emerald-50/70 px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="flex size-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-medium text-emerald-950">
                Akun Aktif Anda: <strong>{currentUser.name}</strong> ({currentUser.email})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-white border border-emerald-300 px-2 py-0.5 text-[11px] font-black text-emerald-900 shadow-2xs">
                {currentDetails.badgeLabel}
              </span>
              <span className="rounded-md bg-emerald-800 text-white px-2 py-0.5 text-[11px] font-semibold">
                {currentUser.division || currentDetails.divisionLabel}
              </span>
            </div>
          </div>
        )}

        {/* Modal Body: Left Sidebar (List Levels) & Right Content (Level Detail) */}
        <div className="grid flex-1 grid-cols-1 overflow-hidden md:grid-cols-[280px_1fr]">
          {/* Left Navigation: Levels List */}
          <div className="border-r border-zinc-100 bg-zinc-50/60 p-3 overflow-y-auto space-y-1.5">
            <p className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
              Pilih Tingkatan Akun
            </p>
            {ALL_LEVELS.map((lvl) => {
              const isActive = selectedLevelId === lvl.id;
              const isUserLvl = currentDetails.levelNumber === lvl.num && (
                lvl.id !== 'audit' || currentDetails.levelCode === 'audit'
              );

              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setSelectedLevelId(lvl.id)}
                  className={`w-full text-left rounded-2xl p-3 transition-all flex flex-col gap-1 border ${
                    isActive
                      ? 'bg-white border-emerald-500/80 shadow-sm ring-2 ring-emerald-500/10'
                      : 'bg-transparent border-transparent hover:bg-white/80 hover:border-zinc-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-black ${isActive ? 'text-emerald-950' : 'text-zinc-800'}`}>
                      {lvl.label}
                    </span>
                    {isUserLvl && (
                      <span className="rounded-full bg-emerald-100 px-1.5 py-0.2 text-[9px] font-extrabold text-emerald-800">
                        Anda
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500 line-clamp-1 leading-snug">
                    {lvl.desc}
                  </p>
                </button>
              );
            })}

            {/* Note on Separation */}
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-[10px] text-amber-900 leading-relaxed">
              <strong className="block font-bold text-amber-950 mb-0.5">Prinsip Pemisahan Kewenangan:</strong>
              Pelaksana (Surveyor) dan Audit (SPI) memiliki tugas berbeda: Pelaksana mengeksekusi asesmen &amp; penyaluran; Audit memverifikasi kepatuhan tanpa akses mutasi data.
            </div>
          </div>

          {/* Right Main Content: Level Detailed Matrix & Powers */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
            {/* Level Title & Header Card */}
            <div className={`rounded-3xl border p-5 sm:p-6 ${selectedDetails.badgeColors.bg} ${selectedDetails.badgeColors.border}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-black ${selectedDetails.badgeColors.text} ${selectedDetails.badgeColors.border} bg-white/80 shadow-2xs`}>
                  <Shield className="size-3.5" />
                  {selectedDetails.badgeLabel}
                </span>
                <span className="text-xs font-bold text-zinc-600">
                  {selectedDetails.roleTitle}
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-zinc-800 font-medium">
                {selectedDetails.description}
              </p>
            </div>

            {/* Matrix Across 3 Divisions */}
            <div className="space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-zinc-500">
                Fungsi &amp; Ruang Lingkup Lintas 3 Divisi
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Penerimaan */}
                <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800">
                    <Users className="size-4 shrink-0" />
                    <h4 className="text-xs font-black">Divisi Penerimaan</h4>
                  </div>
                  <p className="text-[11px] text-zinc-600 leading-relaxed">
                    {selectedDetails.levelNumber === 1 && 'Perekaman transaksi ZIS (Tunai, QRIS, Transfer), input data muzakki baru, dan cetak BSZ.'}
                    {selectedDetails.levelNumber === 2 && 'Pemeriksaan rekonsiliasi mutasi bank/gateway, verifikasi transaksi harian, dan validasi muzakki ganda.'}
                    {selectedDetails.levelNumber === 3 && 'Pengesahan penutupan batch rekonsiliasi, otorisasi reversal transaksi, dan pengesahan laporan periodik.'}
                    {selectedDetails.levelNumber === 4 && selectedLevelId === 'audit' && 'Pemeriksaan integritas transaksi penerimaan ZIS, verifikasi histori audit log, dan kepatuhan penerbitan BSZ.'}
                    {selectedDetails.levelNumber === 4 && selectedLevelId === 'pelaksana' && 'Mendukung sosialisasi program kepada mitra dan muzakki bila ditugaskan.'}
                    {selectedDetails.levelNumber === 5 && 'Monitoring total capaian pengumpulan ZIS Kota Tangerang dan tren pertumbuhan muzakki.'}
                    {selectedDetails.levelNumber === 6 && 'Akses konfigurasi rekening bank penerimaan, provider QRIS/payment gateway, dan audit trail mutasi.'}
                  </p>
                </div>

                {/* Penyaluran */}
                <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800">
                    <Layers className="size-4 shrink-0" />
                    <h4 className="text-xs font-black">Divisi Penyaluran</h4>
                  </div>
                  <p className="text-[11px] text-zinc-600 leading-relaxed">
                    {selectedDetails.levelNumber === 1 && 'Pendaftaran mustahik baru, unggah 3 berkas pendukung, dan pengisian data riwayat bantuan.'}
                    {selectedDetails.levelNumber === 2 && 'Pemeriksaan kelengkapan berkas mustahik, verifikasi asnaf, dan koordinasi penugasan amil.'}
                    {selectedDetails.levelNumber === 3 && 'Persetujuan berjenjang permohonan (MPZIS), penetapan program 5 pilar, dan disposisi bantuan.'}
                    {selectedDetails.levelNumber === 4 && selectedLevelId === 'audit' && 'Inspeksi kesesuaian berkas mustahik terhadap asnaf, telaah sampling survei, dan kepatuhan penyaluran.'}
                    {selectedDetails.levelNumber === 4 && selectedLevelId === 'pelaksana' && 'Survei lapangan 5W+1H, scoring Had Kifayah (F-BPP/04), unggah 4 foto, dan serah terima bantuan.'}
                    {selectedDetails.levelNumber === 5 && 'Pemantauan peta sebaran mustahik Kota Tangerang dan evaluasi capaian 5 pilar BAZNAS.'}
                    {selectedDetails.levelNumber === 6 && 'Pengelolaan master program, alokasi kuota per kecamatan, dan verifikasi dokumen pengesahan.'}
                  </p>
                </div>

                {/* Keuangan */}
                <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800">
                    <Landmark className="size-4 shrink-0" />
                    <h4 className="text-xs font-black">Divisi Keuangan &amp; PKP</h4>
                  </div>
                  <p className="text-[11px] text-zinc-600 leading-relaxed">
                    {selectedDetails.levelNumber === 1 && 'Pencatatan mutasi kas harian, registrasi pengeluaran, dan draft dokumen PPD.'}
                    {selectedDetails.levelNumber === 2 && 'Pemeriksaan kesesuaian RAB dan verifikasi berkas permohonan pencairan dana (PPD).'}
                    {selectedDetails.levelNumber === 3 && 'Otorisasi pagu anggaran RKAT, komitmen dana per program, dan persetujuan pencairan kas.'}
                    {selectedDetails.levelNumber === 4 && selectedLevelId === 'audit' && 'Audit buku besar, verifikasi mutasi rekening kas BAZNAS, dan pemeriksaan laporan pertanggungjawaban (LPJ).'}
                    {selectedDetails.levelNumber === 4 && selectedLevelId === 'pelaksana' && 'Verifikasi tanda terima realisasi uang muka / pencairan langsung di lapangan.'}
                    {selectedDetails.levelNumber === 5 && 'Pemantauan saldo kas riil, realisasi anggaran RKAT, dan laporan keuangan komprehensif.'}
                    {selectedDetails.levelNumber === 6 && 'Pengelolaan Master RKAT, Master COA Akuntansi PKP (PSAK 109), dan pemetaan relasi pembukuan.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Powers vs Limitations */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Powers */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-emerald-900 font-black text-xs">
                  <CheckCircle2 className="size-4 text-emerald-600" />
                  <span>Kewenangan Utama (Key Capabilities)</span>
                </div>
                <ul className="space-y-1.5 text-[11px] text-zinc-700">
                  {selectedDetails.powers.map((p, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="size-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Limitations */}
              <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-rose-900 font-black text-xs">
                  <AlertTriangle className="size-4 text-rose-600" />
                  <span>Batasan &amp; Proteksi Sistem (Safeguards)</span>
                </div>
                <ul className="space-y-1.5 text-[11px] text-zinc-700">
                  {selectedDetails.limitations.map((l, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="size-1.5 rounded-full bg-rose-600 mt-1.5 shrink-0" />
                      <span>{l}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Systematic SOP Banner */}
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Info className="size-5 text-zinc-500 shrink-0" />
                <p className="text-[11px] text-zinc-600 leading-relaxed">
                  Hak akses diterapkan secara <strong>enforced di level backend &amp; database</strong>, bukan hanya menyembunyikan menu frontend. Setiap aktivitas penting tercatat permanen dalam Audit Log BAZNAS.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
              >
                Tutup Panduan
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
