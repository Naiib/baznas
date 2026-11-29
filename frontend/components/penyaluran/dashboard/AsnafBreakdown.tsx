import { UsersRound } from 'lucide-react';
import { terbilang } from '@/lib/public-portal/currency';
import type { DashboardData } from './dashboard-data';

function formatAmount(value: number) {
  return `Rp ${Math.round(value || 0).toLocaleString('id-ID')}`;
}

export function AsnafBreakdown({ data }: { data: DashboardData }) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 shadow-[0_10px_30px_rgba(15,23,42,0.04)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-900">
            <UsersRound className="size-4 text-emerald-700" />
            Komposisi 8 Asnaf
          </div>
          <p className="mt-1 text-xs sm:text-sm text-zinc-500">Distribusi amanah untuk {data.periodLabel.toLowerCase()}</p>
        </div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">100%</span>
      </div>

      {data.asnaf.length === 0 ? (
        <div className="py-8 text-center text-xs font-semibold text-slate-500">
          Belum ada transaksi tervalidasi untuk periode ini.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {data.asnaf.map((item) => (
            <div key={item.id} className="group flex flex-col gap-1 border-b border-zinc-100 pb-2.5 last:border-b-0 last:pb-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs sm:text-sm">
                <span className="font-bold text-zinc-800">{item.name} <span className="font-medium text-zinc-400">· {item.beneficiaries.toLocaleString('id-ID')} jiwa</span></span>
                <span className="font-black tabular-nums text-zinc-900 text-right">
                  {item.percentage}% · <span className="font-bold text-emerald-800">{formatAmount(item.amount)}</span>
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-zinc-100 my-0.5" aria-label={`${item.name} ${item.percentage}%`}>
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${item.percentage}%`, backgroundColor: item.color }} />
              </div>
              {item.amount > 0 && (
                <p className="text-[10px] sm:text-[11px] italic text-emerald-800/90 text-right leading-tight font-medium">
                  {terbilang(item.amount)}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
