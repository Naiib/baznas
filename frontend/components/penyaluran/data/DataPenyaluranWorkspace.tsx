'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  CircleAlert,
  ExternalLink,
  MapPinned,
  Search,
  WalletCards,
  FileSpreadsheet,
  X,
  ChevronRight,
  Calendar,
  Users,
  Coins,
  CheckCircle2,
  Clock,
  Filter
} from 'lucide-react';
import { api } from '@/lib/api/client';
import type { PenyaluranTransaction } from '@/lib/api/types';

type ProgramSummary = {
  name: string;
  count: number;
  amount: number;
  recipients: Set<string>;
  statuses: Map<string, number>;
  period: string;
  transactions: PenyaluranTransaction[];
};

const money = (amount: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount);

const date = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
    : 'Tanggal belum dicatat';

export function DataPenyaluranWorkspace() {
  const [transactions, setTransactions] = useState<PenyaluranTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [modalProgram, setModalProgram] = useState<ProgramSummary | null>(null);
  const [modalQuery, setModalQuery] = useState('');
  const [modalStatus, setModalStatus] = useState('');

  useEffect(() => {
    let active = true;
    api
      .getPenyaluranTransactions()
      .then((result) => {
        if (active) setTransactions(result.data || []);
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Data penyaluran tidak dapat dimuat.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const programs = useMemo(() => {
    const grouped = new Map<string, ProgramSummary>();
    transactions.forEach((item) => {
      const name = item.program || item.purpose || 'Program belum dikategorikan';
      const group = grouped.get(name) || {
        name,
        count: 0,
        amount: 0,
        recipients: new Set<string>(),
        statuses: new Map<string, number>(),
        period: '',
        transactions: [],
      };
      group.count += 1;
      group.amount += Number(item.amount) || 0;
      group.recipients.add(String(item.mustahik_id));
      group.statuses.set(item.status, (group.statuses.get(item.status) || 0) + 1);
      const stamp = item.disbursement_date || item.created_at || '';
      if (stamp > group.period) group.period = stamp;
      group.transactions.push(item);
      grouped.set(name, group);
    });
    return [...grouped.values()].sort((a, b) => b.amount - a.amount);
  }, [transactions]);

  const filtered = useMemo(() => {
    return programs
      .filter((program) => {
        const matching = program.transactions.filter((item) => {
          const searchable = [item.recipient_name, item.program, item.purpose, item.kecamatan, item.transaction_number, item.ppd_number]
            .join(' ')
            .toLocaleLowerCase();
          return (!query.trim() || searchable.includes(query.trim().toLocaleLowerCase())) && (!status || item.status === status);
        });
        return matching.length > 0;
      })
      .map((program) => {
        if (!status && !query) return program;
        const matching = program.transactions.filter((item) => {
          const searchable = [item.recipient_name, item.program, item.purpose, item.kecamatan, item.transaction_number, item.ppd_number]
            .join(' ')
            .toLocaleLowerCase();
          return (!query.trim() || searchable.includes(query.trim().toLocaleLowerCase())) && (!status || item.status === status);
        });
        return {
          ...program,
          transactions: matching,
          count: matching.length,
          amount: matching.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
        };
      });
  }, [programs, query, status]);

  const total = transactions.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const recipientCount = new Set(transactions.map((item) => String(item.mustahik_id))).size;
  const statuses = [...new Set(transactions.map((item) => item.status))].sort();

  const exportProgramCsv = (prog: ProgramSummary) => {
    const headers = ['Nomor Transaksi', 'Penerima', 'Kecamatan', 'Tujuan', 'Nominal', 'Status', 'Tanggal'];
    const rows = prog.transactions.map((t) => [
      `"${t.transaction_number || t.ppd_number || ''}"`,
      `"${t.recipient_name || ''}"`,
      `"${t.kecamatan || ''}"`,
      `"${t.purpose || ''}"`,
      Number(t.amount) || 0,
      `"${t.status || ''}"`,
      `"${t.disbursement_date || t.created_at || ''}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `penyaluran-${prog.name.toLowerCase().replace(/\s+/g, '-')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const modalTransactions = useMemo(() => {
    if (!modalProgram) return [];
    return modalProgram.transactions.filter((item) => {
      const matchQuery =
        !modalQuery.trim() ||
        [item.recipient_name, item.kecamatan, item.transaction_number, item.ppd_number, item.purpose]
          .join(' ')
          .toLowerCase()
          .includes(modalQuery.trim().toLowerCase());
      const matchStatus = !modalStatus || item.status === modalStatus;
      return matchQuery && matchStatus;
    });
  }, [modalProgram, modalQuery, modalStatus]);

  return (
    <main className="mx-auto w-full max-w-[1440px] space-y-6 pb-12">
      {/* Header Banner */}
      <header className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-800 p-6 text-white shadow-xl sm:p-8">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex size-2 rounded-full bg-emerald-400 animate-pulse" />
              <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-200">Data Aktual Database</p>
            </div>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Data Penyaluran</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-emerald-100">
              Komparasi data global penyaluran dana ZIS, rincian per program, dan pelacakan transaksi penerima manfaat.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/penyaluran/peta"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 px-4 text-sm font-bold text-white hover:bg-white/10 transition"
            >
              <MapPinned className="size-4 text-emerald-300" />
              Peta Sebaran
            </Link>
            <Link
              href="/penyaluran/transaksi"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-emerald-950 hover:bg-emerald-50 shadow-sm transition"
            >
              Jurnal Transaksi
              <ArrowUpRight className="size-4" />
            </Link>
            <Link
              href="/portal-mustahik"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 px-4 text-sm font-bold text-white hover:bg-white/10 transition"
            >
              Portal Mustahik
            </Link>
            <Link
              href="/cek-pengajuan"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 px-4 text-sm font-bold text-white hover:bg-white/10 transition"
            >
              Cek Pengajuan
              <ExternalLink className="size-4 text-emerald-300" />
            </Link>
          </div>
        </div>

        {/* Global Summary Cards */}
        <div className="mt-7 grid gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm border border-white/10">
            <div className="flex items-center justify-between text-emerald-200">
              <span className="text-xs font-bold uppercase tracking-wider">Total Nominal Tersalur</span>
              <Coins className="size-4" />
            </div>
            <p className="mt-2 text-2xl font-black tracking-tight">{loading ? '—' : money(total)}</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm border border-white/10">
            <p className="text-xs font-bold text-emerald-100">Penerima unik</p>
            <p className="mt-2 text-2xl font-black tracking-tight">{loading ? '—' : recipientCount.toLocaleString('id-ID')}</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm border border-white/10">
            <div className="flex items-center justify-between text-emerald-200">
              <span className="text-xs font-bold uppercase tracking-wider">Kategori Program</span>
              <WalletCards className="size-4" />
            </div>
            <p className="mt-2 text-2xl font-black tracking-tight">{loading ? '—' : programs.length}</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm border border-white/10">
            <div className="flex items-center justify-between text-emerald-200">
              <span className="text-xs font-bold uppercase tracking-wider">Total Transaksi</span>
              <CheckCircle2 className="size-4" />
            </div>
            <p className="mt-2 text-2xl font-black tracking-tight">{loading ? '—' : transactions.length.toLocaleString('id-ID')}</p>
          </div>
        </div>
      </header>

      {/* Filter and Search Bar */}
      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_240px]">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <label htmlFor="distribution-search" className="sr-only">
              Cari transaksi atau program
            </label>
            <input
              id="distribution-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari program, penerima, wilayah, atau nomor transaksi..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-100 transition"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="size-4 text-slate-400 shrink-0" />
            <label className="sr-only" htmlFor="distribution-status">
              Filter status
            </label>
            <select
              id="distribution-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            >
              <option value="">Semua Status</option>
              {statuses.map((val) => (
                <option key={val} value={val}>
                  {val}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Program Cards Comparison Grid */}
      {loading ? (
        <div aria-live="polite" className="grid min-h-64 place-items-center rounded-3xl border border-slate-200 bg-white text-sm font-semibold text-slate-500">
          Memuat data komparasi penyaluran…
        </div>
      ) : transactions.length === 0 && !error ? (
        <div className="grid min-h-64 place-items-center rounded-3xl border border-slate-200 bg-white text-center p-8">
          <div>
            <WalletCards className="mx-auto size-12 text-slate-300" />
            <p className="mt-3 text-lg font-black text-slate-900">Belum ada transaksi penyaluran</p>
            <p className="mt-1 text-sm text-slate-500">Data akan terisi otomatis setelah transaksi dicatat.</p>
          </div>
        </div>
      ) : !filtered.length && !error ? (
        <div className="grid min-h-48 place-items-center rounded-3xl border border-slate-200 bg-white text-sm font-semibold text-slate-500">
          Tidak ada hasil untuk pencarian ini.
        </div>
      ) : (
        <section aria-label="Komparasi data global per program" className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((program) => {
            const isExpanded = expanded === program.name;
            const topStatus = [...program.statuses.entries()].sort((a, b) => b[1] - a[1])[0];

            return (
              <article
                key={program.name}
                className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-200"
              >
                {/* Main Card Content (Clickable - Buka Rincian Lengkap) */}
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => {
                    setExpanded(isExpanded ? null : program.name);
                    setModalProgram(program);
                  }}
                  className="block w-full p-6 text-left cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 select-none"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-emerald-800">
                        Program Pilar
                      </span>
                      <h2 className="mt-2 text-xl font-black text-slate-900 group-hover:text-emerald-900 transition-colors">
                        {program.name}
                      </h2>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                      {program.count} Transaksi
                    </span>
                  </div>

                  <div className="mt-5 space-y-3">
                    <div className="rounded-2xl bg-emerald-50/60 p-4 border border-emerald-100/50">
                      <p className="text-xs font-bold text-emerald-800">Total Nilai Penyaluran</p>
                      <p className="mt-1 text-2xl font-black text-emerald-950">{money(program.amount)}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[11px] font-semibold text-slate-500">Penerima Manfaat</p>
                        <p className="mt-1 text-base font-black text-slate-900">
                          {program.recipients.size.toLocaleString('id-ID')} Jiwa
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[11px] font-semibold text-slate-500">Status Dominan</p>
                        <p className="mt-1 text-xs font-black text-slate-800 truncate" title={topStatus?.[0] || 'Tersalur'}>
                          {topStatus?.[0] || 'Tersalur'} ({topStatus?.[1] || program.count})
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-slate-500 pt-1">
                      <Calendar className="size-3.5 text-slate-400" />
                      <span>Periode: {date(program.period)}</span>
                    </div>
                  </div>
                </button>

                {/* Card Footer Actions */}
                <div className="border-t border-slate-100 bg-slate-50/70 px-6 py-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setExpanded(isExpanded ? null : program.name)}
                    className="text-xs font-bold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 outline-none"
                  >
                    {isExpanded ? 'Tutup Pratinjau' : 'Pratinjau Singkat'}
                    <ChevronRight className={`size-3.5 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalProgram(program)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 transition"
                  >
                    Rincian Lengkap
                    <ArrowUpRight className="size-3.5" />
                  </button>
                </div>

                {/* Inline Quick Preview */}
                {isExpanded && (
                  <div className="border-t border-slate-100 p-5 bg-white divide-y divide-slate-100">
                    <p className="text-xs font-black uppercase tracking-wider text-slate-500 mb-3">5 Transaksi Terkini</p>
                    {program.transactions.slice(0, 5).map((tx) => (
                      <div key={tx.id} className="py-2.5 flex items-center justify-between text-xs">
                        <div className="min-w-0 pr-2">
                          <p className="font-bold text-slate-900 truncate">{tx.recipient_name}</p>
                          <p className="text-[11px] text-slate-500">
                            {tx.transaction_number && <span className="font-mono font-bold mr-1.5">{tx.transaction_number}</span>}
                            {tx.kecamatan || 'Kota Tangerang'}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-black text-emerald-800">{money(Number(tx.amount) || 0)}</p>
                          <span className="text-[10px] text-slate-400">{date(tx.disbursement_date || tx.created_at)}</span>
                        </div>
                      </div>
                    ))}
                    {program.transactions.length > 5 && (
                      <button
                        type="button"
                        onClick={() => setModalProgram(program)}
                        className="w-full pt-3 text-center text-xs font-bold text-emerald-800 hover:underline"
                      >
                        Lihat {program.transactions.length - 5} transaksi lainnya...
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* Comprehensive Drilldown Modal */}
      {modalProgram && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-program-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col rounded-3xl bg-white shadow-2xl overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-emerald-950 px-6 py-5 text-white sm:px-8">
              <div>
                <span className="text-xs font-black uppercase tracking-widest text-emerald-300">Rincian Lengkap Data Penyaluran</span>
                <h2 id="modal-program-title" className="mt-1 text-2xl font-black">
                  {modalProgram.name}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportProgramCsv(modalProgram)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-2 text-xs font-bold text-white transition"
                  title="Ekspor CSV"
                >
                  <FileSpreadsheet className="size-4" />
                  <span className="hidden sm:inline">Ekspor CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalProgram(null)}
                  className="grid size-10 place-items-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
                  aria-label="Tutup jendela rincian"
                >
                  <X className="size-5" />
                </button>
              </div>
            </div>

            {/* Modal Summary KPI Strip */}
            <div className="grid grid-cols-2 gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-4 sm:px-8">
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Total Nominal</p>
                <p className="mt-1 text-lg font-black text-emerald-900">{money(modalProgram.amount)}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Total Transaksi</p>
                <p className="mt-1 text-lg font-black text-slate-900">{modalProgram.count} Transaksi</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Penerima Unik</p>
                <p className="mt-1 text-lg font-black text-slate-900">{modalProgram.recipients.size} Jiwa</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Penyaluran Terakhir</p>
                <p className="mt-1 text-xs font-black text-slate-700">{date(modalProgram.period)}</p>
              </div>
            </div>

            {/* Modal Filter / Search Controls */}
            <div className="p-4 sm:px-8 border-b border-slate-100 bg-white">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={modalQuery}
                    onChange={(e) => setModalQuery(e.target.value)}
                    placeholder="Cari penerima, wilayah, atau nomor transaksi..."
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-xs outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
                <select
                  value={modalStatus}
                  onChange={(e) => setModalStatus(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
                >
                  <option value="">Semua Status</option>
                  {[...modalProgram.statuses.keys()].map((st) => (
                    <option key={st} value={st}>
                      {st} ({modalProgram.statuses.get(st)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Modal Transactions Table */}
            <div className="flex-1 overflow-y-auto p-4 sm:px-8">
              {modalTransactions.length === 0 ? (
                <div className="py-12 text-center text-sm font-semibold text-slate-500">
                  Tidak ada transaksi yang cocok dengan filter ini.
                </div>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-700 font-bold uppercase tracking-wider">
                      <th className="py-3 px-3">No. Transaksi / PPD</th>
                      <th className="py-3 px-3">Penerima Manfaat</th>
                      <th className="py-3 px-3">Wilayah</th>
                      <th className="py-3 px-3">Peruntukan</th>
                      <th className="py-3 px-3 text-right">Nominal</th>
                      <th className="py-3 px-3 text-center">Status</th>
                      <th className="py-3 px-3">Tanggal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {modalTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-3 font-mono font-bold text-slate-700">
                          {tx.transaction_number || tx.ppd_number || tx.form_number || `TX-${tx.id}`}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-black text-slate-900">{tx.recipient_name}</p>
                          <p className="text-[10px] text-slate-400">ID: {tx.mustahik_id}</p>
                        </td>
                        <td className="py-3 px-3 text-slate-600 font-medium">
                          {tx.kecamatan || 'Kota Tangerang'}
                        </td>
                        <td className="py-3 px-3 text-slate-600 max-w-xs truncate" title={tx.purpose || tx.payment_type}>
                          {tx.purpose || tx.payment_type || 'Bantuan Langsung'}
                        </td>
                        <td className="py-3 px-3 text-right font-black text-emerald-900">
                          {money(Number(tx.amount) || 0)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            {tx.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                          {date(tx.disbursement_date || tx.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Modal Footer */}
            <div className="border-t border-slate-100 bg-slate-50 px-6 py-4 flex items-center justify-between sm:px-8">
              <span className="text-xs text-slate-500">
                Menampilkan <strong>{modalTransactions.length}</strong> dari <strong>{modalProgram.transactions.length}</strong> transaksi.
              </span>
              <button
                type="button"
                onClick={() => setModalProgram(null)}
                className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 transition"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
