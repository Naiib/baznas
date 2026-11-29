import Link from 'next/link';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { terbilang } from '@/lib/public-portal/currency';
import type { DashboardData } from './dashboard-data';

function formatAmount(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

const CATEGORY_MAP: Record<string, string> = {
  cerdas: 'Pendidikan & Beasiswa',
  sehat: 'Kesehatan & Layanan Medis',
  makmur: 'Pemberdayaan Ekonomi & UMKM',
  peduli: 'Kemanusiaan & Tanggap Bencana',
  takwa: 'Dakwah & Advokasi Keumatan',
};

export function ProgramImpactGrid({ data }: { data: DashboardData }) {
  const [selected, setSelected] = useState<DashboardData['programs'][number] | null>(null);

  const getCleanCategory = (program: DashboardData['programs'][number]) => {
    const key = program.id?.toLowerCase() || '';
    if (CATEGORY_MAP[key]) return CATEGORY_MAP[key];
    if (program.category && program.category.toLowerCase() !== program.name.toLowerCase()) {
      return program.category;
    }
    for (const [k, v] of Object.entries(CATEGORY_MAP)) {
      if (program.name.toLowerCase().includes(k)) return v;
    }
    return 'Pilar Program BAZNAS';
  };

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 pb-6 shadow-[0_10px_30px_rgba(15,23,42,0.04)]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-900">
            <Sparkles className="size-4 text-emerald-700" />
            Alokasi & Dampak 5 Pilar
          </div>
          <p className="mt-1 text-xs sm:text-sm text-zinc-500">Dampak yang terbentuk sepanjang {data.periodLabel.toLowerCase()}</p>
        </div>
        <Link href="/penyaluran/program" className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-900">
          Lihat semua program <ArrowUpRight className="size-3.5" />
        </Link>
      </div>

      {data.programs.length === 0 ? (
        <div className="py-8 text-center text-xs font-semibold text-slate-500">
          Belum ada transaksi tervalidasi untuk periode ini.
        </div>
      ) : (
        <div className="mt-5 grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-5">
          {data.programs.map((program) => {
            const cleanCategory = getCleanCategory(program);
            return (
              <button
                type="button"
                key={program.id}
                onClick={() => setSelected(program)}
                aria-label={`Rincian ${program.name}`}
                className="group relative overflow-hidden rounded-xl border border-zinc-200 bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md outline-none focus:outline-none ring-0 cursor-pointer text-left"
              >
                <span className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: program.accent }} />
                <p className="mt-1 text-sm font-black text-zinc-900 group-hover:text-emerald-800">{program.name}</p>
                <p className="mt-0.5 text-[11px] text-zinc-500 font-medium">{cleanCategory}</p>
                <p className="mt-3 text-base sm:text-lg font-black tracking-tight text-zinc-950 break-words">
                  {formatAmount(program.amount)}
                </p>
                {program.amount > 0 && (
                  <p className="mt-0.5 text-[10px] text-emerald-800 italic font-semibold leading-tight line-clamp-2">
                    {terbilang(program.amount)}
                  </p>
                )}
                <p className="mt-2 text-xs font-semibold text-zinc-600">
                  {program.percentage}% · {program.beneficiaries.toLocaleString('id-ID')} jiwa
                </p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                  <div className="h-full rounded-full" style={{ width: `${program.progress}%`, backgroundColor: program.accent }} />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-zinc-500">Capaian {program.progress}%</span>
                  <span className={program.change >= 0 ? 'font-bold text-emerald-700' : 'font-bold text-rose-600'}>
                    {program.change >= 0 ? '+' : ''}{program.change}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
      {selected && (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="pillar-detail-title" className="w-full max-w-lg rounded-2xl bg-white p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Program pilar · {data.periodLabel}</p>
                <h2 id="pillar-detail-title" className="mt-2 text-xl font-black text-slate-950">{selected.name}</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Tutup rincian" className="rounded-lg px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100">Tutup</button>
            </div>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 font-semibold">{getCleanCategory(selected)}</p>
            <div className="mt-4 rounded-xl bg-slate-50 p-3 sm:p-4 border border-slate-100">
              <p className="text-xs font-semibold text-slate-500">Total Alokasi Dana</p>
              <p className="text-xl sm:text-2xl font-black text-slate-950 mt-1">{formatAmount(selected.amount)}</p>
              {selected.amount > 0 && (
                <p className="text-xs font-bold italic text-emerald-800 mt-0.5">{terbilang(selected.amount)}</p>
              )}
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2.5">
              {[
                ['Porsi', `${selected.percentage}%`],
                ['Penerima', `${selected.beneficiaries.toLocaleString('id-ID')} jiwa`],
                ['Capaian program', `${selected.progress}%`],
                ['Pertumbuhan', `${selected.change >= 0 ? '+' : ''}${selected.change}%`],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <dt className="text-xs font-semibold text-slate-500">{label}</dt>
                  <dd className="mt-1 text-sm sm:text-base font-black text-slate-950">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
              <strong>Kriteria penerima:</strong> mustahik terverifikasi sesuai asesmen dan ketentuan program. Rincian alokasi ini mengikuti data dashboard; data penerima per program tersedia melalui modul program.
            </div>
            <Link href="/penyaluran/program" className="mt-4 inline-flex min-h-11 items-center text-sm font-bold text-emerald-800">
              Buka pengelolaan program <ArrowUpRight className="ml-1 size-4" />
            </Link>
          </section>
        </div>
      )}
    </section>
  );
}
