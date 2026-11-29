import React, { useState } from 'react';
import { Users, Layers3, WalletCards } from 'lucide-react';
import { terbilang } from '@/lib/public-portal/currency';
import type { DashboardData } from './dashboard-data';

export function ImpactMetrics({ data }: { data: DashboardData }) {
  const formatRupiah = (num: number) =>
    `Rp ${Math.round(num || 0).toLocaleString('id-ID')}`;
  const targetProgress = data.summary.target > 0
    ? Math.min(100, Math.round((data.summary.totalDisbursed / data.summary.target) * 100))
    : 0;

  const [detail, setDetail] = useState<string | null>(null);
  const metrics = [
    {
      title: `Realisasi ZIS · ${data.periodLabel}`,
      value: formatRupiah(data.summary.totalDisbursed),
      terbilangText: data.summary.totalDisbursed > 0 ? terbilang(data.summary.totalDisbursed) : null,
      note: data.summary.target > 0 ? `Target RKAT ${formatRupiah(data.summary.target)} · ${targetProgress}% tercapai` : 'Target RKAT belum dikonfigurasi',
      Icon: WalletCards,
      source: 'Ringkasan penyaluran tervalidasi dari API overview.'
    },
    {
      title: 'Mustahik Terbantu',
      value: `${data.summary.beneficiaries.toLocaleString('id-ID')} jiwa`,
      terbilangText: null,
      note: 'Terverifikasi pada periode aktif',
      Icon: Users,
      source: 'Jumlah penerima terverifikasi pada periode terpilih.'
    },
    {
      title: 'Program Aktif',
      value: `${data.summary.activePrograms} program`,
      terbilangText: null,
      note: `${data.summary.transactions.toLocaleString('id-ID')} transaksi penyaluran`,
      Icon: Layers3,
      source: 'Program dan transaksi yang tercatat pada ringkasan.'
    },
    {
      title: 'Efisiensi Rasio',
      value: data.summary.effectiveness === undefined ? 'Belum tersedia' : `${data.summary.effectiveness}%`,
      terbilangText: null,
      note: 'Rasio efektivitas penyaluran',
      Icon: WalletCards,
      source: 'Rasio efektivitas dari API overview.'
    },
  ];
  return (
    <>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-200 shadow-[0_10px_30px_rgba(15,23,42,0.04)]">
      {metrics.map(({ title, value, terbilangText, note, Icon }, idx) => (
        <button
          key={title}
          type="button"
          onClick={() => setDetail(title)}
          className={`min-h-24 sm:min-h-32 bg-white p-3.5 sm:p-5 text-left transition hover:bg-emerald-50 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-emerald-700 ${
            idx === 0 ? 'col-span-2 sm:col-span-1 lg:col-span-1' : idx === 3 ? 'col-span-2 sm:col-span-1 lg:col-span-1' : 'col-span-1'
          }`}
        >
          <p className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500">
            <Icon className="size-3.5 text-emerald-700 shrink-0" />
            <span className="truncate">{title}</span>
          </p>
          <p className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-black tracking-tight text-zinc-950 break-words">{value}</p>
          {terbilangText && (
            <p className="mt-1 text-[10px] sm:text-[11px] font-semibold italic text-emerald-800 leading-snug">
              {terbilangText}
            </p>
          )}
          <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-zinc-500 leading-tight">{note}</p>
          {title.startsWith('Realisasi ZIS') && (
            <div className="mt-2.5 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-zinc-600">
                <span>Capaian target RKAT</span>
                <span>{targetProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-100">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                  style={{ width: `${targetProgress}%` }}
                />
              </div>
            </div>
          )}
        </button>
      ))}
    </div>
    {detail && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetail(null); }}><section role="dialog" aria-modal="true" aria-labelledby="metric-detail-title" className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Rincian metrik · {data.periodLabel}</p><h2 id="metric-detail-title" className="mt-2 text-xl font-black text-slate-950">{detail}</h2></div><button type="button" onClick={() => setDetail(null)} aria-label="Tutup rincian" className="rounded-lg px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100">Tutup</button></div><p className="mt-5 text-2xl font-black text-slate-950">{metrics.find((item) => item.title === detail)?.value}</p><p className="mt-2 text-sm text-slate-600">{metrics.find((item) => item.title === detail)?.note}</p><div className="mt-5 rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-700">Sumber & konteks</p><p className="mt-1 text-sm text-slate-600">{metrics.find((item) => item.title === detail)?.source}</p><p className="mt-2 text-xs text-slate-500">Perbandingan tren rinci mengikuti ketersediaan layanan data live.</p></div></section></div>}
    </>
  );
}
