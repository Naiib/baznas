'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FileCheck2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Search,
  Building,
  CreditCard,
  User,
  Calendar,
  X
} from 'lucide-react';
import { api } from '@/lib/api/client';

const money = (val: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);

export default function KeuanganPencairanPage() {
  const [ppdList, setPpdList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Verification modal state
  const [selectedPpd, setSelectedPpd] = useState<any>(null);
  const [verifyStatus, setVerifyStatus] = useState<'verified' | 'rejected'>('verified');
  const [verifyNotes, setVerifyNotes] = useState('');
  const [verifySubmitting, setVerifySubmitting] = useState(false);

  const fetchPpd = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.keuangan.getPpdList().catch(() => ({ data: [] }));
      const list = Array.isArray(res.data) ? res.data : (res.data as any)?.items || [];
      setPpdList(list);
    } catch (err: any) {
      setError(err?.message || 'Gagal memuat daftar PPD.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPpd();
  }, []);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPpd) return;

    setVerifySubmitting(true);
    try {
      await api.keuangan.verifyPpdDisbursement(Number(selectedPpd.id), {
        verification_status: verifyStatus,
        amount: Number(selectedPpd.total_amount || selectedPpd.amount || 0),
        notes: verifyNotes,
      });
      alert(`PPD #${selectedPpd.id} berhasil di-${verifyStatus === 'verified' ? 'verifikasi & disetujui' : 'tolak'}.`);
      setSelectedPpd(null);
      setVerifyNotes('');
      fetchPpd();
    } catch (err: any) {
      alert(err?.message || 'Gagal memproses verifikasi PPD.');
    } finally {
      setVerifySubmitting(false);
    }
  };

  const filtered = ppdList.filter((item) => {
    const s = search.toLowerCase();
    return (
      !s ||
      [item.ppd_number, item.recipient_name, item.program, String(item.id)]
        .join(' ')
        .toLowerCase()
        .includes(s)
    );
  });

  return (
    <div className="space-y-6 pb-12 font-sans">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Verifikasi Pencairan PPD</h1>
          <p className="text-xs text-slate-500 mt-1">
            Pemeriksaan dokumen pengajuan pencairan dana (PPD) dari divisi Penyaluran sebelum realisasi kas.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchPpd}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
          Segarkan Data
        </button>
      </header>

      {/* Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor PPD, nama mustahik, program..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-xs outline-none focus:border-emerald-500 focus:bg-white"
          />
        </div>
      </div>

      {/* PPD List Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                <th className="p-3.5">ID / No. PPD</th>
                <th className="p-3.5">Penerima Manfaat</th>
                <th className="p-3.5">Program</th>
                <th className="p-3.5">Rekening Bank</th>
                <th className="p-3.5 text-right">Nominal PPD</th>
                <th className="p-3.5">Status Penyaluran</th>
                <th className="p-3.5 text-center">Verifikasi Keuangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    Tidak ada permohonan pencairan PPD yang perlu diverifikasi saat ini.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition">
                    <td className="p-3.5 font-mono text-slate-700 font-bold">
                      {item.ppd_number || `PPD-${item.id}`}
                    </td>
                    <td className="p-3.5">
                      <p className="font-bold text-slate-900">{item.recipient_name || 'Mustahik Terdaftar'}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{item.recipient_type || 'Individu'}</p>
                    </td>
                    <td className="p-3.5 text-slate-700">{item.program || 'Program BAZNAS'}</td>
                    <td className="p-3.5">
                      <p className="font-bold text-slate-800">{item.bank_name || 'Transfer Bank'}</p>
                      <p className="text-[10px] text-slate-500 font-mono">{item.bank_account_number || '-'}</p>
                    </td>
                    <td className="p-3.5 text-right font-black text-emerald-800">
                      {money(Number(item.total_amount || item.amount || 0))}
                    </td>
                    <td className="p-3.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                        {item.status || 'Diajukan'}
                      </span>
                    </td>
                    <td className="p-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPpd(item);
                          setVerifyStatus('verified');
                          setVerifyNotes('');
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-800 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 shadow-xs"
                      >
                        <FileCheck2 className="size-3" />
                        Verifikasi Keuangan
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Verification Dialog */}
      {selectedPpd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">Verifikasi Pencairan Kas PPD</h3>
                <p className="text-xs text-slate-500">Nomor: {selectedPpd.ppd_number || `PPD-${selectedPpd.id}`}</p>
              </div>
              <button onClick={() => setSelectedPpd(null)} className="text-slate-400 hover:text-slate-600">
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleVerify} className="mt-4 space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Penerima Manfaat:</span>
                  <span className="font-bold text-slate-900">{selectedPpd.recipient_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Nominal Pencairan:</span>
                  <span className="font-black text-emerald-800">
                    {money(Number(selectedPpd.total_amount || selectedPpd.amount || 0))}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Rekening Tujuan:</span>
                  <span className="font-mono text-slate-800">
                    {selectedPpd.bank_name} {selectedPpd.bank_account_number} a.n {selectedPpd.bank_account_name || selectedPpd.recipient_name}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Keputusan Verifikasi
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVerifyStatus('verified')}
                    className={`rounded-xl p-3 text-xs font-bold border transition flex items-center justify-center gap-2 ${
                      verifyStatus === 'verified'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <CheckCircle2 className="size-4 text-emerald-600" />
                    Setujui &amp; Cairkan
                  </button>
                  <button
                    type="button"
                    onClick={() => setVerifyStatus('rejected')}
                    className={`rounded-xl p-3 text-xs font-bold border transition flex items-center justify-center gap-2 ${
                      verifyStatus === 'rejected'
                        ? 'border-rose-600 bg-rose-50 text-rose-900'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <XCircle className="size-4 text-rose-600" />
                    Tolak Pencairan
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Audit Keuangan &amp; Verifikator
                </label>
                <textarea
                  rows={3}
                  required
                  value={verifyNotes}
                  onChange={(e) => setVerifyNotes(e.target.value)}
                  placeholder="Kesesuaian berkas kwitansi, SPK, atau alasan penolakan..."
                  className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-800 focus:border-emerald-500 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedPpd(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={verifySubmitting}
                  className={`rounded-xl px-4 py-2 text-xs font-bold text-white transition disabled:opacity-50 ${
                    verifyStatus === 'verified'
                      ? 'bg-emerald-800 hover:bg-emerald-700'
                      : 'bg-rose-800 hover:bg-rose-700'
                  }`}
                >
                  {verifySubmitting ? 'Memproses...' : 'Simpan Keputusan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
