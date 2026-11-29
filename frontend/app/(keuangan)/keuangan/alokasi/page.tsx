'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Layers,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Wallet,
  CreditCard,
  FileCheck2,
  X
} from 'lucide-react';
import { api } from '@/lib/api/client';

const money = (val: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);

export default function KeuanganAlokasiPage() {
  const [allocations, setAllocations] = useState<any[]>([]);
  const [postedTransactions, setPostedTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // New allocation modal
  const [showNewAllocation, setShowNewAllocation] = useState(false);
  const [selectedTxId, setSelectedTxId] = useState('');
  const [allocSubmitting, setAllocSubmitting] = useState(false);

  // New commitment modal
  const [showCommitment, setShowCommitment] = useState(false);
  const [targetAllocation, setTargetAllocation] = useState<any>(null);
  const [commitmentPpdId, setCommitmentPpdId] = useState('');
  const [commitmentAmount, setCommitmentAmount] = useState('');
  const [commitSubmitting, setCommitSubmitting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [allocRes, txRes] = await Promise.all([
        api.keuangan.getAllocations().catch(() => ({ data: [] })),
        api.penerimaan.getTransactions({ status: 'Posted' }).catch(() => ({ data: [] })),
      ]);

      setAllocations(allocRes.data || []);
      const txItems = Array.isArray(txRes.data) ? txRes.data : (txRes.data as any)?.items || [];
      setPostedTransactions(txItems);
    } catch (err: any) {
      setError(err?.message || 'Gagal memuat daftar alokasi dana.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const sourceTx = postedTransactions.find((t) => String(t.id) === String(selectedTxId));
    if (!sourceTx) {
      alert('Pilih transaksi sumber yang valid.');
      return;
    }

    setAllocSubmitting(true);
    try {
      await api.keuangan.createAllocation({
        source_transaction_id: Number(sourceTx.id),
        fund_type: sourceTx.fund_type || 'Zakat Maal',
        amount: Number(sourceTx.net_amount || sourceTx.amount),
      });
      alert('Alokasi dana berhasil dibuat dan dicatat ke dalam Ledger.');
      setShowNewAllocation(false);
      setSelectedTxId('');
      fetchData();
    } catch (err: any) {
      alert(err?.message || 'Gagal membuat alokasi dana.');
    } finally {
      setAllocSubmitting(false);
    }
  };

  const handleCreateCommitment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetAllocation) return;
    const numAmount = Number(commitmentAmount.replace(/\D/g, ''));
    if (!numAmount || numAmount <= 0) {
      alert('Nominal komitmen tidak valid.');
      return;
    }

    setCommitSubmitting(true);
    try {
      await api.keuangan.createCommitment({
        allocation_id: Number(targetAllocation.id),
        amount: numAmount,
        ppd_id: commitmentPpdId ? Number(commitmentPpdId) : undefined,
      });
      alert('Komitmen dana PPD berhasil dicatat.');
      setShowCommitment(false);
      setTargetAllocation(null);
      setCommitmentAmount('');
      setCommitmentPpdId('');
      fetchData();
    } catch (err: any) {
      alert(err?.message || 'Gagal mencatat komitmen dana.');
    } finally {
      setCommitSubmitting(false);
    }
  };

  const filtered = allocations.filter((item) => {
    const s = search.toLowerCase();
    return (
      !s ||
      [item.fund_type, item.transaction_number, item.donor_name, String(item.id)]
        .join(' ')
        .toLowerCase()
        .includes(s)
    );
  });

  return (
    <div className="space-y-6 pb-12 font-sans">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Alokasi &amp; Komitmen Dana</h1>
          <p className="text-xs text-slate-500 mt-1">
            Penetapan alokasi pos penerimaan berstatus Posted untuk komitmen program penyaluran mustahik.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchData}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
            Segarkan
          </button>
          <button
            type="button"
            onClick={() => setShowNewAllocation(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 shadow-xs"
          >
            <Plus className="size-3.5" />
            Alokasikan Penerimaan
          </button>
        </div>
      </header>

      {/* Info Card */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs text-emerald-950 flex items-start gap-3">
        <FileCheck2 className="size-5 text-emerald-800 shrink-0 mt-0.5" />
        <div>
          <strong className="block font-bold">Integritas Alur Dana BAZNAS:</strong>
          <span>
            Hanya transaksi Penerimaan yang telah berstatus <strong>Posted</strong> dan tervalidasi yang dapat dialokasikan ke program Penyaluran. Setiap alokasi secara otomatis menghasilkan entri kredit pada Buku Kas.
          </span>
        </div>
      </div>

      {/* Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari jenis dana, muzakki, ID alokasi..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-xs outline-none focus:border-emerald-500 focus:bg-white"
          />
        </div>
      </div>

      {/* Allocations Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                <th className="p-3.5">ID Alokasi</th>
                <th className="p-3.5">Jenis Dana</th>
                <th className="p-3.5">Sumber Transaksi</th>
                <th className="p-3.5 text-right">Plafon Alokasi</th>
                <th className="p-3.5 text-right">Telah Dikomitmenkan</th>
                <th className="p-3.5 text-right">Sisa Alokasi</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-center">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">
                    Belum ada data alokasi dana yang tercatat.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const rem = Number(item.remaining_amount) || (Number(item.amount) - (Number(item.committed_amount) || 0));
                  return (
                    <tr key={item.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-mono text-slate-500">ALC-{item.id}</td>
                      <td className="p-3.5 font-bold text-slate-900">{item.fund_type}</td>
                      <td className="p-3.5">
                        <p className="font-mono text-[11px] text-slate-700">{item.transaction_number || `TX-${item.source_transaction_id}`}</p>
                        <p className="text-[10px] text-slate-400">{item.donor_name || 'Muzakki Terdaftar'}</p>
                      </td>
                      <td className="p-3.5 text-right font-bold text-slate-900">{money(item.amount)}</td>
                      <td className="p-3.5 text-right font-bold text-purple-700">{money(item.committed_amount || 0)}</td>
                      <td className="p-3.5 text-right font-black text-emerald-800">{money(rem)}</td>
                      <td className="p-3.5">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
                          {item.status || 'Approved'}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setTargetAllocation(item);
                            setShowCommitment(true);
                          }}
                          disabled={rem <= 0}
                          className="inline-flex items-center gap-1 rounded-xl bg-purple-50 px-3 py-1.5 text-[11px] font-bold text-purple-800 hover:bg-purple-100 border border-purple-200 disabled:opacity-40"
                        >
                          <CreditCard className="size-3" />
                          Komit PPD
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Allocation Modal */}
      {showNewAllocation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-black text-slate-900">Alokasikan Transaksi Penerimaan</h3>
              <button onClick={() => setShowNewAllocation(false)} className="text-slate-400 hover:text-slate-600">
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAllocation} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pilih Transaksi Penerimaan (Status: Posted)
                </label>
                <select
                  required
                  value={selectedTxId}
                  onChange={(e) => setSelectedTxId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs font-medium text-slate-800"
                >
                  <option value="">-- Pilih Transaksi --</option>
                  {postedTransactions.map((tx) => (
                    <option key={tx.id} value={tx.id}>
                      #{tx.id} · {tx.transaction_number || 'TX'} · {tx.fund_type} · {money(Number(tx.net_amount || tx.amount))} ({tx.donor_name || 'Muzakki'})
                    </option>
                  ))}
                </select>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                Pembuatan alokasi akan mengunci transaksi penerimaan agar tidak dialokasikan ganda, dan menambahkan saldo kredit ke pos jenis dana terkait pada ledger.
              </p>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNewAllocation(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={allocSubmitting}
                  className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {allocSubmitting ? 'Memproses...' : 'Buat Alokasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Commitment Modal */}
      {showCommitment && targetAllocation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-black text-slate-900">Komitmen Dana ke PPD Penyaluran</h3>
              <button onClick={() => setShowCommitment(false)} className="text-slate-400 hover:text-slate-600">
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCommitment} className="mt-4 space-y-4">
              <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1">
                <p>Alokasi Sumber: <strong>ALC-{targetAllocation.id} ({targetAllocation.fund_type})</strong></p>
                <p>Sisa Plafon Tersedia: <strong className="text-emerald-800">{money(Number(targetAllocation.remaining_amount) || Number(targetAllocation.amount))}</strong></p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nomor ID PPD Penyaluran (Opsional jika umum)
                </label>
                <input
                  type="number"
                  value={commitmentPpdId}
                  onChange={(e) => setCommitmentPpdId(e.target.value)}
                  placeholder="Contoh: 12"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs font-medium text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nominal Komitmen Dana (Rp)
                </label>
                <input
                  type="text"
                  required
                  value={commitmentAmount}
                  onChange={(e) => setCommitmentAmount(e.target.value)}
                  placeholder="Contoh: 15.000.000"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs font-bold text-slate-900 focus:border-emerald-500 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCommitment(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={commitSubmitting}
                  className="rounded-xl bg-purple-800 px-4 py-2 text-xs font-bold text-white hover:bg-purple-700 disabled:opacity-50"
                >
                  {commitSubmitting ? 'Menyimpan...' : 'Kunci Komitmen Dana'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
