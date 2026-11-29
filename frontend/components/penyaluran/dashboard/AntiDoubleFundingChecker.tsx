'use client';

import React, { useState } from 'react';
import { Search, ShieldAlert, ShieldCheck, AlertTriangle, History, ArrowRight } from 'lucide-react';

interface PastDisbursement {
  id: string;
  program: string;
  date: string;
  amount: number;
  asnaf: string;
  status: 'Tersalurkan';
}

interface MustahikRecord {
  nik: string;
  nama: string;
  alamat: string;
  kecamatan: string;
  kelurahan: string;
  statusDukcapil: 'Terverifikasi Padan';
  history: PastDisbursement[];
}

const SAMPLE_MUSTAHIK_DB: Record<string, MustahikRecord> = {
  '3671011205840001': {
    nik: '3671011205840001',
    nama: 'Ahmad Supriyadi',
    alamat: 'Jl. Daan Mogot KM 19 RT 02/03',
    kecamatan: 'Batuceper',
    kelurahan: 'Batuceper',
    statusDukcapil: 'Terverifikasi Padan',
    history: [
      { id: 'TRX-2026-001', program: 'Peduli (Kemanusiaan)', date: '15 Maret 2026', amount: 1_500_000, asnaf: 'Fakir', status: 'Tersalurkan' },
    ],
  },
  '3671044509790003': {
    nik: '3671044509790003',
    nama: 'Nurhayati binti Hasan',
    alamat: 'Jl. KH. Hasyim Ashari No. 42 RT 01/05',
    kecamatan: 'Cipondoh',
    kelurahan: 'Kenanga',
    statusDukcapil: 'Terverifikasi Padan',
    history: [],
  },
  '3671082301900005': {
    nik: '3671082301900005',
    nama: 'Mulyadi Sastrawan',
    alamat: 'Kp. Cicadas RT 04/02',
    kecamatan: 'Cibodas',
    kelurahan: 'Cibodasari',
    statusDukcapil: 'Terverifikasi Padan',
    history: [
      { id: 'TRX-2026-089', program: 'Sehat (Kesehatan)', date: '10 Februari 2026', amount: 3_200_000, asnaf: 'Miskin', status: 'Tersalurkan' },
      { id: 'TRX-2026-142', program: 'Peduli (Kemanusiaan)', date: '28 Mei 2026', amount: 1_000_000, asnaf: 'Miskin', status: 'Tersalurkan' },
    ],
  },
};

export function AntiDoubleFundingChecker() {
  const [searchNik, setSearchNik] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<MustahikRecord | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNik = searchNik.trim();
    if (!cleanNik) return;
    setHasSearched(true);
    if (SAMPLE_MUSTAHIK_DB[cleanNik]) {
      setSelectedRecord(SAMPLE_MUSTAHIK_DB[cleanNik]);
    } else {
      // Mock generated clean record for any valid 16 digit NIK
      if (cleanNik.length === 16 && /^\d+$/.test(cleanNik)) {
        setSelectedRecord({
          nik: cleanNik,
          nama: 'Warga Terdata (Simulasi NIK Baru)',
          alamat: 'Kota Tangerang, Banten',
          kecamatan: 'Kota Tangerang',
          kelurahan: 'Domisili Terverifikasi',
          statusDukcapil: 'Terverifikasi Padan',
          history: [],
        });
      } else {
        setSelectedRecord(null);
      }
    }
  };

  const handleQuickSelect = (nik: string) => {
    setSearchNik(nik);
    setHasSearched(true);
    setSelectedRecord(SAMPLE_MUSTAHIK_DB[nik] || null);
  };

  function formatRupiah(num: number) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
  }

  const isDoubleFundingRisk = (selectedRecord?.history.length ?? 0) > 0;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-zinc-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
              <ShieldCheck className="size-4" />
            </span>
            <h3 className="text-sm font-bold text-zinc-900">Validasi NIK & Anti-Double Funding Mustahik</h3>
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            Deteksi riwayat penyaluran ZIS lintas 5 pilar dalam tahun berjalan untuk mencegah tumpang tindih pendanaan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-zinc-500 font-semibold">Coba sampel:</span>
          <button
            type="button"
            onClick={() => handleQuickSelect('3671044509790003')}
            className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 font-mono text-zinc-700 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-300 transition-colors"
          >
            Nik Bersih (Cipondoh)
          </button>
          <button
            type="button"
            onClick={() => handleQuickSelect('3671011205840001')}
            className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 font-mono text-zinc-700 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-300 transition-colors"
          >
            1x Salur (Batuceper)
          </button>
          <button
            type="button"
            onClick={() => handleQuickSelect('3671082301900005')}
            className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 font-mono text-zinc-700 hover:bg-rose-50 hover:text-rose-800 hover:border-rose-300 transition-colors"
          >
            2x Salur (Cibodas)
          </button>
        </div>
      </div>

      {/* Input Search Form */}
      <form onSubmit={handleSearch} className="mt-4 flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
          <input
            type="text"
            value={searchNik}
            onChange={(e) => setSearchNik(e.target.value)}
            placeholder="Masukkan 16 digit NIK KTP Mustahik (contoh: 3671011205840001)"
            maxLength={16}
            className="w-full rounded-lg border border-zinc-300 pl-9 pr-3 py-2 text-xs font-mono text-zinc-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition-colors cursor-pointer"
        >
          <span>Periksa NIK</span>
          <ArrowRight className="size-3.5" />
        </button>
      </form>

      {/* Search Result */}
      {hasSearched && (
        <div className="mt-4">
          {!selectedRecord ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 flex items-center gap-2.5">
              <AlertTriangle className="size-4 shrink-0" />
              <span>Format NIK tidak valid. Pastikan memasukkan 16 digit angka NIK KTP yang terdaftar di Dukcapil.</span>
            </div>
          ) : (
            <div className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50/50 p-4">
              {/* Profile Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-lg border border-zinc-200">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-zinc-900 text-sm">{selectedRecord.nama}</span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      {selectedRecord.statusDukcapil}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 font-mono">NIK: {selectedRecord.nik}</p>
                  <p className="text-xs text-zinc-500">
                    {selectedRecord.alamat} · Kec. {selectedRecord.kecamatan}, Kel. {selectedRecord.kelurahan}
                  </p>
                </div>

                {/* Status Indicator */}
                <div>
                  {!isDoubleFundingRisk ? (
                    <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-emerald-900 text-xs font-bold">
                      <ShieldCheck className="size-5 text-emerald-700 shrink-0" />
                      <div>
                        <span>CLEAN - BEBAS DOUBLE FUNDING</span>
                        <p className="text-[10px] font-normal text-emerald-700">Belum ada bantuan ZIS dalam tahun berjalan. Layak diproses.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-300 px-3 py-2 text-amber-950 text-xs font-bold">
                      <ShieldAlert className="size-5 text-amber-700 shrink-0" />
                      <div>
                        <span>PERINGATAN DOUBLE FUNDING ({selectedRecord.history.length}x)</span>
                        <p className="text-[10px] font-normal text-amber-800">Tercatat menerima bantuan periode ini. Butuh otorisasi Kabid.</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* History Table if any */}
              {isDoubleFundingRisk && (
                <div className="bg-white rounded-lg border border-zinc-200 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-800 mb-2.5">
                    <History className="size-4 text-amber-700" />
                    <span>Riwayat Penyaluran ZIS Tahun Berjalan:</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-zinc-50 text-zinc-500 font-semibold border-b border-zinc-200">
                        <tr>
                          <th className="px-3 py-2">ID Transaksi</th>
                          <th className="px-3 py-2">Program Pilar</th>
                          <th className="px-3 py-2">Tanggal Realisasi</th>
                          <th className="px-3 py-2">Asnaf</th>
                          <th className="px-3 py-2 text-right">Nominal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {selectedRecord.history.map((item) => (
                          <tr key={item.id}>
                            <td className="px-3 py-2 font-mono font-bold text-emerald-800">{item.id}</td>
                            <td className="px-3 py-2 font-semibold text-zinc-900">{item.program}</td>
                            <td className="px-3 py-2 text-zinc-600">{item.date}</td>
                            <td className="px-3 py-2 text-zinc-600">{item.asnaf}</td>
                            <td className="px-3 py-2 text-right font-bold text-zinc-900">{formatRupiah(item.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
