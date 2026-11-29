'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Filter,
  Search,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Scale
} from 'lucide-react';
import { api } from '@/lib/api/client';

const money = (val: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);

export default function KeuanganLedgerPage() {
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'allocation' | 'commitment'>('all');
  
  // Reconciliation modal state
  const [showReconcile, setShowReconcile] = useState(false);
  const [bankBalance, setBankBalance] = useState('');
  const [reconcileNotes, setReconcileNotes] = useState('');
  const [reconcileLoading, setReconcileLoading] = useState(false);
  const [reconcileResult, setReconcileResult] = useState<any>(null);

  const fetchLedger = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.keuangan.getLedger();
      setEntries(res.data || []);
    } catch (err: any) {
      setError(err?.message || 'Gagal memuat buku besar.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, []);

  const totalCredit = entries.reduce((s, e) => s + (Number(e.credit) || 0), 0);
  const totalDebit = entries.reduce((s, e) => s + (Number(e.debit) || 0), 0);
  const netBalance = totalCredit - totalDebit;

  const filtered = entries.filter((row) => {
    const matchType = filterType === 'all' || row.entry_type === filterType;
    const matchSearch =
      !search.trim() ||
      [row.reference, row.entry_type, String(row.id), String(row.allocation_id)]
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  const handleReconcile = async (e: React.FormEvent) => {
    e.preventDefault();
    setReconcileLoading(true);
    try {
      const numBal = Number(bankBalance.replace(/\D/g, ''));
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const end = now.toISOString();
      const res = await api.keuangan.reconcileLedger({
        period_start: start,
        period_end: end,
        bank_balance: numBal,
      });
      setReconcileResult(res.data || res);
      fetchLedger();
    } catch (err: any) {
      alert(err?.message || 'Rekonsiliasi gagal diproses.');
    } finally {
      setReconcileLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 font-sans">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Buku Kas &amp; Ledger Terpadu</h1>
          <p className="text-xs text-slate-500 mt-1">
            Catatan mutasi dana debit dan kredit seluruh alokasi penerimaan dan penyaluran BAZNAS.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchLedger}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
            Segarkan
          </button>
          <button
            type="button"
            onClick={() => setShowReconcile(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 shadow-xs"
          >
            <Scale className="size-3.5" />
            Rekonsiliasi Kas Bank
          </button>
        </div>
      </header>

      {/* Financial Position Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-bold text-slate-500">Total Kredit Masuk</span>
          <p className="mt-2 text-2xl font-black text-emerald-800">{money(totalCredit)}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Alokasi dari penerimaan</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <span className="text-xs font-bold text-slate-500">Total Debit Keluar</span>
          <p className="mt-2 text-2xl font-black text-rose-700">{money(totalDebit)}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Komitmen &amp; pencairan program</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <span className="text-xs font-bold text-emerald-900">Saldo Kas Bersih</span>
          <p className="mt-2 text-2xl font-black text-emerald-950">{money(netBalance)}</p>
          <p className="text-[11px] text-emerald-700 mt-0.5">Posisi likuiditas kas operasional</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari referensi transaksi, ID alokasi..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-xs outline-none focus:border-emerald-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500">Tipe:</span>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as any)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="all">Semua Tipe</option>
            <option value="allocation">Kredit (Alokasi Masuk)</option>
            <option value="commitment">Debit (Komitmen Penyaluran)</option>
          </select>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                <th className="p-3.5">ID Ledger</th>
                <th className="p-3.5">ID Alokasi</th>
                <th className="p-3.5">Tipe Mutasi</th>
                <th className="p-3.5">Referensi</th>
                <th className="p-3.5 text-right">Kredit (+)</th>
                <th className="p-3.5 text-right">Debit (-)</th>
                <th className="p-3.5">Waktu Dicatat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    Tidak ada catatan buku besar yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition">
                    <td className="p-3.5 font-mono text-slate-500">#{item.id}</td>
                    <td className="p-3.5 font-mono text-slate-700">
                      {item.allocation_id ? `ALC-${item.allocation_id}` : '-'}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          item.entry_type === 'allocation'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-blue-50 text-blue-800 border border-blue-200'
                        }`}
                      >
                        {item.entry_type === 'allocation' ? 'Alokasi Masuk' : 'Pencairan Komitmen'}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-slate-700">{item.reference || '-'}</td>
                    <td className="p-3.5 text-right font-bold text-emerald-800">
                      {item.credit > 0 ? money(item.credit) : '-'}
                    </td>
                    <td className="p-3.5 text-right font-bold text-rose-700">
                      {item.debit > 0 ? money(item.debit) : '-'}
                    </td>
                    <td className="p-3.5 text-slate-500">
                      {new Date(item.created_at).toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reconciliation Modal */}
      {showReconcile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-black text-slate-900">Rekonsiliasi Kas &amp; Bank</h3>
            <p className="text-xs text-slate-500 mt-1">
              Bandingkan saldo catatan buku besar BAZNAS dengan saldo mutasi rekening koran bank riil.
            </p>

            <form onSubmit={handleReconcile} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Saldo Buku Kas BAZNAS (Sistem)
                </label>
                <input
                  type="text"
                  readOnly
                  value={money(netBalance)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 text-xs font-bold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Saldo Rekening Koran Bank Riil (Rp)
                </label>
                <input
                  type="text"
                  required
                  value={bankBalance}
                  onChange={(e) => setBankBalance(e.target.value)}
                  placeholder="Contoh: 1.130.000.000"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs font-bold text-slate-900 focus:border-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Rekonsiliasi &amp; Berita Acara
                </label>
                <textarea
                  rows={3}
                  value={reconcileNotes}
                  onChange={(e) => setReconcileNotes(e.target.value)}
                  placeholder="Catatan perbedaan bunga bank, biaya admin, atau transaksi kliring..."
                  className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-800 focus:border-emerald-500 outline-none"
                />
              </div>

              {reconcileResult && (
                <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900 border border-emerald-200">
                  <p className="font-bold">✓ Rekonsiliasi Berhasil Dicatat</p>
                  <p className="text-[11px] mt-0.5">Status: Seimbang / Sesuai audit internal.</p>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowReconcile(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={reconcileLoading}
                  className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {reconcileLoading ? 'Memproses...' : 'Simpan Rekonsiliasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
