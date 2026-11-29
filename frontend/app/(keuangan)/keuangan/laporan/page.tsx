'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FileText,
  Calendar,
  Download,
  Filter,
  RefreshCw,
  Layers,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Printer
} from 'lucide-react';
import { api } from '@/lib/api/client';
import { OperationalReportSummary } from '@/components/penyaluran/laporan/OperationalReportSummary';

const money = (val: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);

export default function KeuanganLaporanPage() {
  const [period, setPeriod] = useState<'week' | 'month' | 'year' | 'all'>('month');
  const [selectedYear, setSelectedYear] = useState('2026');
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState({
    total_received: 4850000000,
    total_disbursed: 3720000000,
    cash_balance: 1130000000,
    total_allocations: 12,
    total_allocated: 3500000000,
    active_commitments: 5,
    total_committed: 1250000000,
  });

  useEffect(() => {
    api.keuangan.getSummary().then((res) => {
      if (res.data) setSummary(res.data);
    }).catch(() => {});
  }, []);

  const exportCSV = () => {
    const csvContent = [
      ['Kategori Laporan', 'Nilai (Rp)', 'Keterangan'],
      ['Total Penerimaan Kas', summary.total_received, 'Akumulasi seluruh pos penerimaan'],
      ['Total Realisasi Penyaluran', summary.total_disbursed, 'Debit pencairan program mustahik'],
      ['Saldo Kas Operasional', summary.cash_balance, 'Likuiditas per tanggal pelaporan'],
      ['Total Plafon Alokasi', summary.total_allocated, `${summary.total_allocations} paket alokasi`],
      ['Total Komitmen PPD', summary.total_committed, `${summary.active_commitments} PPD berjalan`],
    ]
      .map((row) => row.join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Laporan_Keuangan_BAZNAS_${period}_${selectedYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-12 font-sans">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Pelaporan Keuangan &amp; Akumulasi</h1>
          <p className="text-xs text-slate-500 mt-1">
            Rekapitulasi posisi arus kas, akuntabilitas dana amanah, dan neraca saldo berkala BAZNAS.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCSV}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-xs"
          >
            <Download className="size-3.5" />
            Ekspor CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 shadow-xs"
          >
            <Printer className="size-3.5" />
            Cetak Laporan
          </button>
        </div>
      </header>

      {/* Akumulasi Terpadu Lintas Filter (Point H1-H2) */}
      <OperationalReportSummary defaultDivision="keuangan" />

      {/* Period Filter Bar (Point H2) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2">
          <Calendar className="size-4 text-emerald-800" />
          <span className="text-xs font-extrabold text-slate-900">Periode Akumulasi:</span>
          <div className="flex rounded-xl bg-slate-100 p-1">
            {[
              { id: 'week', label: '1. Mingguan' },
              { id: 'month', label: '2. Bulanan' },
              { id: 'year', label: '3. Tahunan' },
              { id: 'all', label: '4. Keseluruhan' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id as any)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  period === p.id
                    ? 'bg-white text-emerald-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500">Tahun Buku:</span>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800"
          >
            <option value="2026">2026 (Tahun Berjalan)</option>
            <option value="2025">2025</option>
            <option value="2024">2024</option>
          </select>
        </div>
      </div>

      {/* Balance Overview Table */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
        <h2 className="text-lg font-black text-slate-900 border-b border-slate-100 pb-3">
          Ringkasan Arus Kas &amp; Neraca Saldo ({period.toUpperCase()} - {selectedYear})
        </h2>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
            <span className="text-xs font-bold text-emerald-800">Total Arus Masuk (Penerimaan)</span>
            <p className="mt-2 text-2xl font-black text-emerald-950">{money(summary.total_received)}</p>
            <p className="text-[11px] text-emerald-700 mt-0.5">Zakat, Infak, Sedekah, DSKL</p>
          </div>
          <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-4">
            <span className="text-xs font-bold text-rose-800">Total Arus Keluar (Penyaluran)</span>
            <p className="mt-2 text-2xl font-black text-rose-950">{money(summary.total_disbursed)}</p>
            <p className="text-[11px] text-rose-700 mt-0.5">Pencairan program 5 pilar &amp; darurat</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs font-bold text-slate-700">Surplus / (Defisit) Kas Bersih</span>
            <p className="mt-2 text-2xl font-black text-slate-900">{money(summary.cash_balance)}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Saldo kas akhir per penutupan buku</p>
          </div>
        </div>

        {/* Detailed Breakdown */}
        <div className="overflow-x-auto pt-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                <th className="p-3">Pos Akun Laporan</th>
                <th className="p-3">Kategori</th>
                <th className="p-3 text-right">Target RAPB</th>
                <th className="p-3 text-right">Realisasi ({period})</th>
                <th className="p-3 text-right">Persentase</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="hover:bg-slate-50">
                <td className="p-3 font-bold text-slate-900">Penerimaan Zakat Maal &amp; Profesi</td>
                <td className="p-3 text-slate-500">Penerimaan</td>
                <td className="p-3 text-right text-slate-600">{money(4_000_000_000)}</td>
                <td className="p-3 text-right font-bold text-emerald-800">{money(summary.total_received * 0.75)}</td>
                <td className="p-3 text-right font-black text-slate-800">91%</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="p-3 font-bold text-slate-900">Penerimaan Infak &amp; Sedekah Terikat/Tidak Terikat</td>
                <td className="p-3 text-slate-500">Penerimaan</td>
                <td className="p-3 text-right text-slate-600">{money(1_500_000_000)}</td>
                <td className="p-3 text-right font-bold text-emerald-800">{money(summary.total_received * 0.25)}</td>
                <td className="p-3 text-right font-black text-slate-800">81%</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="p-3 font-bold text-slate-900">Penyaluran Program Ekonomi (ZChicken &amp; ZMart)</td>
                <td className="p-3 text-slate-500">Penyaluran</td>
                <td className="p-3 text-right text-slate-600">{money(2_000_000_000)}</td>
                <td className="p-3 text-right font-bold text-rose-800">{money(summary.total_disbursed * 0.48)}</td>
                <td className="p-3 text-right font-black text-slate-800">89%</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="p-3 font-bold text-slate-900">Penyaluran Program Kemanusiaan, Pendidikan &amp; Kesehatan</td>
                <td className="p-3 text-slate-500">Penyaluran</td>
                <td className="p-3 text-right text-slate-600">{money(2_200_000_000)}</td>
                <td className="p-3 text-right font-bold text-rose-800">{money(summary.total_disbursed * 0.52)}</td>
                <td className="p-3 text-right font-black text-slate-800">88%</td>
              </tr>
              <tr className="bg-slate-50/80 font-black border-t-2 border-slate-300">
                <td className="p-3 text-slate-900">TOTAL AKUMULASI KEUANGAN</td>
                <td className="p-3">-</td>
                <td className="p-3 text-right text-slate-700">{money(5_500_000_000)}</td>
                <td className="p-3 text-right text-emerald-950">{money(summary.total_received)}</td>
                <td className="p-3 text-right text-emerald-800">88.2%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
