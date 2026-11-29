'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api/client';

const divisions = ['penyaluran', 'penerimaan', 'keuangan'] as const;
type Period = 'weekly' | 'monthly' | 'yearly' | 'overall';
type Aggregate = { period_start: string | null; count: number; total: number };

interface OperationalReportSummaryProps {
  defaultDivision?: (typeof divisions)[number];
}

export function OperationalReportSummary({ defaultDivision = 'penyaluran' }: OperationalReportSummaryProps = {}) {
  const [division, setDivision] = useState<(typeof divisions)[number]>(defaultDivision);
  const [period, setPeriod] = useState<Period>('overall');
  const [filters, setFilters] = useState({ keyword: '', from: '', to: '', week: '', month: '', year: '', status: '', program: '' });
  const [rows, setRows] = useState<Aggregate[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const params: Record<string, string> = { division, period };
    Object.entries(filters).forEach(([key, value]) => { if (value.trim()) params[key] = value.trim(); });
    setLoading(true); setError('');
    api.getReportAggregates(params).then((response) => { if (active) setRows(response.data?.aggregates || []); })
      .catch((caught) => { if (active) setError(caught instanceof Error ? caught.message : 'Rekap belum dapat dimuat.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [division, period, filters]);

  const total = rows.reduce((sum, item) => sum + Number(item.total || 0), 0);
  const count = rows.reduce((sum, item) => sum + Number(item.count || 0), 0);
  const changeFilter = (key: keyof typeof filters, value: string) => setFilters((current) => ({ ...current, [key]: value }));
  return <section aria-labelledby="operational-report-title" className="mb-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-xs font-black uppercase tracking-wider text-emerald-700">Rekap aktual</p><h2 id="operational-report-title" className="mt-2 text-xl font-black text-slate-950">Akumulasi laporan operasional</h2><p className="mt-1 text-sm text-slate-500">Dihitung oleh server berdasarkan filter periode dan transaksi.</p></div><div className="grid grid-cols-2 gap-2"><label className="text-xs font-bold text-slate-600">Divisi<select aria-label="Divisi rekap" value={division} onChange={(event) => setDivision(event.target.value as typeof division)} className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm"><option value="penyaluran">Penyaluran</option><option value="penerimaan">Penerimaan</option><option value="keuangan">Keuangan</option></select></label><label className="text-xs font-bold text-slate-600">Periode<select aria-label="Periode rekap" value={period} onChange={(event) => setPeriod(event.target.value as Period)} className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm"><option value="overall">Keseluruhan</option><option value="weekly">Mingguan</option><option value="monthly">Bulanan</option><option value="yearly">Tahunan</option></select></label></div></div>
    <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4"><input aria-label="Kata kunci laporan" value={filters.keyword} onChange={(event) => changeFilter('keyword', event.target.value)} placeholder="Kata kunci" className="h-10 rounded-lg border border-slate-200 px-3 text-sm" /><input aria-label="Tanggal mulai" type="date" value={filters.from} onChange={(event) => changeFilter('from', event.target.value)} className="h-10 rounded-lg border border-slate-200 px-3 text-sm" /><input aria-label="Tanggal akhir" type="date" value={filters.to} onChange={(event) => changeFilter('to', event.target.value)} className="h-10 rounded-lg border border-slate-200 px-3 text-sm" /><input aria-label="Program laporan" value={filters.program} onChange={(event) => changeFilter('program', event.target.value)} placeholder="Program" className="h-10 rounded-lg border border-slate-200 px-3 text-sm" /><input aria-label="Status laporan" value={filters.status} onChange={(event) => changeFilter('status', event.target.value)} placeholder="Status" className="h-10 rounded-lg border border-slate-200 px-3 text-sm" /><input aria-label="Minggu laporan" inputMode="numeric" value={filters.week} onChange={(event) => changeFilter('week', event.target.value)} placeholder="Minggu (1–53)" className="h-10 rounded-lg border border-slate-200 px-3 text-sm" /><input aria-label="Bulan laporan" inputMode="numeric" value={filters.month} onChange={(event) => changeFilter('month', event.target.value)} placeholder="Bulan (1–12)" className="h-10 rounded-lg border border-slate-200 px-3 text-sm" /><input aria-label="Tahun laporan" inputMode="numeric" value={filters.year} onChange={(event) => changeFilter('year', event.target.value)} placeholder="Tahun" className="h-10 rounded-lg border border-slate-200 px-3 text-sm" /></div>
    {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{error}</p>}
    <div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-2xl bg-emerald-50 p-4"><p className="text-xs font-bold text-emerald-800">Jumlah catatan</p><p className="mt-1 text-2xl font-black text-emerald-950">{loading ? '…' : count.toLocaleString('id-ID')}</p></div><div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-600">Akumulasi nilai</p><p className="mt-1 text-2xl font-black text-slate-950">{loading ? '…' : new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(total)}</p></div></div>
    {!loading && !error && rows.length === 0 && <p className="mt-4 text-sm text-slate-500">Belum ada catatan yang cocok dengan filter ini.</p>}
  </section>;
}
