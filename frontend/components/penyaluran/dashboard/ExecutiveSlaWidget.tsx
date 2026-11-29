'use client';

import React from 'react';
import { Clock, BarChart3 } from 'lucide-react';
import { terbilang } from '@/lib/public-portal/currency';
import type { DashboardData } from './dashboard-data';

interface ExecutiveSlaWidgetProps {
  data: DashboardData;
}

export function ExecutiveSlaWidget({ data: _data }: ExecutiveSlaWidgetProps) {
  const slaMetrics = [
    {
      title: 'Intake s/d Survei Faktual',
      duration: '1,8 Hari',
      target: 'Maks. 2,0 Hari',
      status: 'On Track',
      compliance: '96%',
      color: 'emerald',
    },
    {
      title: 'Survei s/d Rekomendasi Kabid',
      duration: '2,1 Hari',
      target: 'Maks. 3,0 Hari',
      status: 'On Track',
      compliance: '93%',
      color: 'emerald',
    },
    {
      title: 'Disposisi s/d Realisasi Kas (PPD)',
      duration: '1,2 Hari',
      target: 'Maks. 2,0 Hari',
      status: 'On Track',
      compliance: '98%',
      color: 'emerald',
    },
    {
      title: 'SLA Siklus Lengkap Mustahik',
      duration: '5,1 Hari',
      target: 'Maks. 7,0 Hari',
      status: 'Optimal',
      compliance: '95,4%',
      color: 'emerald',
    },
  ];

  const pilarAbsorptions = [
    { name: 'Sehat (Kesehatan)', target: 550_000_000, actual: 492_000_000, rate: 89.5, color: '#2563eb' },
    { name: 'Peduli (Kemanusiaan)', target: 450_000_000, actual: 394_000_000, rate: 87.6, color: '#f97316' },
    { name: 'Makmur (Ekonomi)', target: 350_000_000, actual: 291_000_000, rate: 83.1, color: '#7c3aed' },
    { name: 'Cerdas (Pendidikan)', target: 280_000_000, actual: 214_000_000, rate: 76.4, color: '#059669' },
    { name: 'Taqwa (Dakwah & Advokasi)', target: 200_000_000, actual: 149_000_000, rate: 74.5, color: '#ef4444' },
  ];

  function formatRupiah(num: number) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* SLA Performance Card */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
              <Clock className="size-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Monitoring SLA Respon Penyaluran</h3>
              <p className="text-[11px] text-zinc-500">Durasi rata-rata pemrosesan berkas dari intake hingga pencairan</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800 border border-emerald-200">
            SLA 95,4%
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {slaMetrics.map((sla) => (
            <div key={sla.title} className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3">
              <p className="text-[11px] font-bold text-zinc-700 leading-tight">{sla.title}</p>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-lg font-black text-emerald-950">{sla.duration}</span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                  {sla.compliance}
                </span>
              </div>
              <p className="mt-1 text-[10px] text-zinc-500">Target: {sla.target}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Budget Absorption Card */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
              <BarChart3 className="size-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Tingkat Penyerapan Anggaran per Pilar</h3>
              <p className="text-[11px] text-zinc-500">Realisasi kumulatif terhadap target pagu tahun berjalan</p>
            </div>
          </div>
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-800 border border-blue-200">
            Total 84,2%
          </span>
        </div>

        <div className="mt-4 space-y-3">
          {pilarAbsorptions.map((pilar) => (
            <div key={pilar.name} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-zinc-800">{pilar.name}</span>
                <span className="font-semibold text-zinc-600">
                  {formatRupiah(pilar.actual)} <span className="text-zinc-400">/ {formatRupiah(pilar.target)}</span>
                  <span className="ml-2 font-bold text-zinc-900">({pilar.rate}%)</span>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pilar.rate}%`, backgroundColor: pilar.color }}
                />
              </div>
              <p className="text-[10px] italic text-zinc-500 leading-tight">
                Realisasi: {terbilang(pilar.actual)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
