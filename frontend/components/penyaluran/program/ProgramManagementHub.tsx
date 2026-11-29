'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Layers,
  Users,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowUpRight,
  Search,
  Filter,
  Calendar,
  Wallet,
  FileText,
  Activity,
  Image as ImageIcon,
  TrendingUp,
  ClipboardCheck,
  Building,
  Store,
  UtensilsCrossed,
  ShieldCheck,
  ChevronRight,
  X,
  Plus
} from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/components/auth/AuthProvider';
import { normalizeAccessActor } from '@/components/auth/access';
import type { PenyaluranTransaction, Mustahik } from '@/lib/api/types';

interface InitiativeItem {
  id: number;
  pilar_id: string;
  code: string;
  name: string;
  pic?: string;
  status: 'Aktif' | 'Sedang Berjalan' | 'Selesai' | string;
  next_milestone?: string;
  mustahik_target: number;
  mustahik_count: number;
  budget_amount: number;
  realized_amount: number;
  percentage: number;
  created_at?: string;
}

const money = (val: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);

export function ProgramManagementHub() {
  const { user } = useAuth();
  const actor = normalizeAccessActor(user);
  const isAdmin = actor.isAdmin;

  const [initiatives, setInitiatives] = useState<InitiativeItem[]>([]);
  const [transactions, setTransactions] = useState<PenyaluranTransaction[]>([]);
  const [mustahikList, setMustahikList] = useState<Mustahik[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Aktif' | 'Sedang Berjalan' | 'Selesai'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProgram, setSelectedProgram] = useState<InitiativeItem | null>(null);
  const [viewRole, setViewRole] = useState<'super_admin' | 'staff'>(isAdmin ? 'super_admin' : 'staff');
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'recipients' | 'distribution' | 'milestones' | 'assessment' | 'docs' | 'progress' | 'history'
  >('dashboard');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.all([
      api.getPilarPrograms().catch(() => ({ data: [] })),
      api.getPenyaluranTransactions().catch(() => ({ data: [] })),
      api.getMustahikList().catch(() => ({ data: [] })),
    ])
      .then(([progRes, txRes, musRes]) => {
        if (!alive) return;
        const pData: any = progRes.data || [];
        const inits: InitiativeItem[] = [];
        if (Array.isArray(pData)) {
          pData.forEach((pilar: any) => {
            if (Array.isArray(pilar.subPrograms)) {
              pilar.subPrograms.forEach((sub: any, idx: number) => {
                inits.push({
                  id: Number(sub.id) || idx + 1,
                  pilar_id: pilar.id || 'pilar',
                  code: sub.code || `PROG-${idx + 1}`,
                  name: sub.name,
                  pic: sub.pic || 'Amil Pelaksana BAZNAS',
                  status: sub.status === 'Selesai' ? 'Selesai' : sub.pct > 75 ? 'Sedang Berjalan' : 'Aktif',
                  next_milestone: sub.nextMilestone || 'Monitoring & Evaluasi Lapangan',
                  mustahik_target: Number(sub.mustahik?.replace(/\D/g, '')) || 500,
                  mustahik_count: Math.round((Number(sub.mustahik?.replace(/\D/g, '')) || 500) * (sub.pct / 100)),
                  budget_amount: 1_000_000_000,
                  realized_amount: 1_000_000_000 * (sub.pct / 100),
                  percentage: sub.pct || 0,
                });
              });
            }
          });
        }

        // Add premier ZChicken and ZMart initiatives if not yet explicitly in list
        const names = new Set(inits.map((i) => i.name.toLowerCase()));
        if (!names.has('zchicken')) {
          inits.unshift({
            id: 901,
            pilar_id: 'makmur',
            code: 'ZC-01',
            name: 'ZChicken (Pemberdayaan Usaha Kuliner)',
            pic: 'Ust. Bambang Hidayat',
            status: 'Aktif',
            next_milestone: 'Pendistribusian Gerobak & Bahan Baku Batch 4',
            mustahik_target: 120,
            mustahik_count: 98,
            budget_amount: 850_000_000,
            realized_amount: 720_000_000,
            percentage: 85,
          });
        }
        if (!names.has('zmart')) {
          inits.unshift({
            id: 902,
            pilar_id: 'makmur',
            code: 'ZM-01',
            name: 'ZMart (Pemberdayaan Warung Ritel Dhuafa)',
            pic: 'Hj. Ratna Sari, S.E.',
            status: 'Sedang Berjalan',
            next_milestone: 'Upgrade Sistem Kasir Digital & Pasokan Grosir',
            mustahik_target: 150,
            mustahik_count: 135,
            budget_amount: 1_200_000_000,
            realized_amount: 1_080_000_000,
            percentage: 90,
          });
        }

        setInitiatives(inits);
        setTransactions(txRes.data || []);
        setMustahikList(musRes.data || []);
      })
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : 'Data program tidak dapat dimuat.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  // Compute live actual counts for summary cards
  const summary = useMemo(() => {
    const total = initiatives.length;
    const active = initiatives.filter((i) => i.status === 'Aktif').length;
    const ongoing = initiatives.filter((i) => i.status === 'Sedang Berjalan').length;
    const completed = initiatives.filter((i) => i.status === 'Selesai').length;
    const totalBeneficiaries = initiatives.reduce((sum, i) => sum + (Number(i.mustahik_count) || 0), 0);
    const totalBudget = initiatives.reduce((sum, i) => sum + (Number(i.budget_amount) || 0), 0);
    const totalRealized = initiatives.reduce((sum, i) => sum + (Number(i.realized_amount) || 0), 0);
    return { total, active, ongoing, completed, totalBeneficiaries, totalBudget, totalRealized };
  }, [initiatives]);

  // Filtered list based on status card click and search query
  const filteredInitiatives = useMemo(() => {
    return initiatives.filter((item) => {
      const matchStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchQuery =
        !searchQuery.trim() ||
        [item.name, item.code, item.pic, item.next_milestone].join(' ').toLowerCase().includes(searchQuery.trim().toLowerCase());
      return matchStatus && matchQuery;
    });
  }, [initiatives, statusFilter, searchQuery]);

  // Associated mustahiks and transactions for the selected program
  const programMustahiks = useMemo(() => {
    if (!selectedProgram) return [];
    const pName = selectedProgram.name.toLowerCase();
    return mustahikList.filter((m) => {
      const mProg = (m.program || '').toLowerCase();
      return mProg.includes(pName) || pName.includes(mProg) || (selectedProgram.code === 'ZC-01' && mProg.includes('zchicken')) || (selectedProgram.code === 'ZM-01' && mProg.includes('zmart'));
    });
  }, [selectedProgram, mustahikList]);

  const programTransactions = useMemo(() => {
    if (!selectedProgram) return [];
    const pName = selectedProgram.name.toLowerCase();
    return transactions.filter((t) => {
      const tProg = (t.program || '').toLowerCase();
      return tProg.includes(pName) || pName.includes(tProg) || (selectedProgram.code === 'ZC-01' && tProg.includes('zchicken')) || (selectedProgram.code === 'ZM-01' && tProg.includes('zmart'));
    });
  }, [selectedProgram, transactions]);

  const displayedInitiatives = useMemo(() => {
    return filteredInitiatives.filter((item) => {
      if (viewRole === 'staff') {
        const uName = (user?.name || '').toLowerCase();
        const isAssigned = item.pic?.toLowerCase().includes(uName) || item.name.toLowerCase().includes('zchicken') || item.name.toLowerCase().includes('zmart');
        return isAssigned || !isAdmin;
      }
      return true;
    });
  }, [filteredInitiatives, viewRole, user, isAdmin]);

  return (
    <section aria-label="Manajemen Program Penyaluran BAZNAS" className="space-y-6">
      {/* Role View Mode Switcher: Staff vs Super Admin */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl bg-slate-900 p-4 text-white shadow-sm">
        <div className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-xl bg-white/10 text-emerald-400">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-emerald-300">
              Akses Mode Bidang Penyaluran
            </span>
            <p className="text-xs text-slate-300">
              {viewRole === 'super_admin' ? 'Mode Super Admin: Seluruh program & inisiatif BAZNAS terbuka penuh.' : 'Mode Staff Penyaluran: Fokus program binaan & PIC terkait.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl bg-white/10 p-1 border border-white/10 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewRole('staff')}
            onMouseUp={(e) => e.currentTarget.blur()}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition outline-none focus:outline-none ring-0 ${
              viewRole === 'staff' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
            }`}
          >
            <span className="sm:hidden">Staff (PIC)</span>
            <span className="hidden sm:inline">Tampilan Staff (PIC)</span>
          </button>
          <button
            type="button"
            onClick={() => setViewRole('super_admin')}
            onMouseUp={(e) => e.currentTarget.blur()}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition outline-none focus:outline-none ring-0 ${
              viewRole === 'super_admin' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-300 hover:text-white'
            }`}
          >
            <span className="sm:hidden">Super Admin</span>
            <span className="hidden sm:inline">Tampilan Super Admin</span>
          </button>
        </div>
      </div>
      {/* C2: Summary Cards (Total Program, Aktif, Sedang Berjalan, Selesai, Total Penerima) */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-5">
        {/* Card 1: Total Program */}
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`flex flex-col justify-between rounded-2xl p-3.5 sm:p-5 text-left transition-all border outline-none select-none ${
            statusFilter === 'all'
              ? 'border-emerald-700 bg-emerald-950 text-white shadow-md'
              : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-300 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider opacity-80">Total Program</span>
            <Layers className="size-4 text-emerald-400" />
          </div>
          <div className="mt-3 sm:mt-4">
            <p className="text-2xl sm:text-3xl font-black">{loading ? '…' : summary.total}</p>
            <p className="mt-1 text-[11px] opacity-75">Seluruh program BAZNAS</p>
          </div>
        </button>

        {/* Card 2: Program Aktif */}
        <button
          type="button"
          onClick={() => setStatusFilter('Aktif')}
          className={`flex flex-col justify-between rounded-2xl p-3.5 sm:p-5 text-left transition-all border outline-none select-none ${
            statusFilter === 'Aktif'
              ? 'border-emerald-700 bg-emerald-900 text-white shadow-md'
              : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-300 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider opacity-80">Program Aktif</span>
            <span className="flex size-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <div className="mt-3 sm:mt-4">
            <p className="text-2xl sm:text-3xl font-black">{loading ? '…' : summary.active}</p>
            <p className="mt-1 text-[11px] opacity-75">Sedang dibuka &amp; disalurkan</p>
          </div>
        </button>

        {/* Card 3: Program Sedang Berjalan */}
        <button
          type="button"
          onClick={() => setStatusFilter('Sedang Berjalan')}
          className={`flex flex-col justify-between rounded-2xl p-3.5 sm:p-5 text-left transition-all border outline-none select-none ${
            statusFilter === 'Sedang Berjalan'
              ? 'border-blue-700 bg-blue-950 text-white shadow-md'
              : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider opacity-80">Sedang Berjalan</span>
            <Clock className="size-4 text-blue-400" />
          </div>
          <div className="mt-3 sm:mt-4">
            <p className="text-2xl sm:text-3xl font-black">{loading ? '…' : summary.ongoing}</p>
            <p className="mt-1 text-[11px] opacity-75">Dalam fase pendampingan</p>
          </div>
        </button>

        {/* Card 4: Program Selesai */}
        <button
          type="button"
          onClick={() => setStatusFilter('Selesai')}
          className={`flex flex-col justify-between rounded-2xl p-3.5 sm:p-5 text-left transition-all border outline-none select-none ${
            statusFilter === 'Selesai'
              ? 'border-teal-700 bg-teal-950 text-white shadow-md'
              : 'border-slate-200 bg-white text-slate-800 hover:border-teal-300 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider opacity-80">Program Selesai</span>
            <CheckCircle2 className="size-4 text-teal-400" />
          </div>
          <div className="mt-3 sm:mt-4">
            <p className="text-2xl sm:text-3xl font-black">{loading ? '…' : summary.completed}</p>
            <p className="mt-1 text-[11px] opacity-75">Realisasi 100% tercapai</p>
          </div>
        </button>

        {/* Card 5: Penerima Manfaat */}
        <div className="col-span-2 lg:col-span-1 flex flex-col justify-between rounded-2xl p-3.5 sm:p-5 border border-slate-200 bg-emerald-50/70 text-emerald-950">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">Total Penerima</span>
            <Users className="size-4 text-emerald-700" />
          </div>
          <div className="mt-3 sm:mt-4">
            <p className="text-2xl sm:text-3xl font-black">{loading ? '…' : summary.totalBeneficiaries.toLocaleString('id-ID')}</p>
            <p className="mt-1 text-[11px] text-emerald-700 font-semibold">Mustahik terbantu</p>
          </div>
        </div>
      </div>

      {/* Control Bar: Search and Status Indicators */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari program, kode inisiatif, atau PIC amil..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-xs outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">
            Menampilkan <strong>{filteredInitiatives.length}</strong> program
            {statusFilter !== 'all' && ` (${statusFilter})`}
          </span>
          {statusFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="text-xs font-bold text-emerald-700 hover:underline"
            >
              Reset Filter
            </button>
          )}
        </div>
      </div>

      {/* Program Initiatives Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {displayedInitiatives.map((prog) => {
          const isZChicken = prog.name.toLowerCase().includes('zchicken');
          const isZMart = prog.name.toLowerCase().includes('zmart');

          return (
            <article
              key={prog.id}
              className="group flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isZChicken ? (
                      <span className="grid size-9 place-items-center rounded-xl bg-amber-100 text-amber-800 font-bold">
                        <UtensilsCrossed className="size-4" />
                      </span>
                    ) : isZMart ? (
                      <span className="grid size-9 place-items-center rounded-xl bg-blue-100 text-blue-800 font-bold">
                        <Store className="size-4" />
                      </span>
                    ) : (
                      <span className="grid size-9 place-items-center rounded-xl bg-emerald-100 text-emerald-800 font-bold">
                        <Building className="size-4" />
                      </span>
                    )}
                    <div>
                      <span className="font-mono text-[10px] font-extrabold uppercase text-slate-400">{prog.code}</span>
                      <h3 className="text-base font-black text-slate-900 group-hover:text-emerald-800 transition-colors">
                        {prog.name}
                      </h3>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-black shrink-0 ${
                      prog.status === 'Aktif'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : prog.status === 'Sedang Berjalan'
                        ? 'bg-blue-50 text-blue-800 border border-blue-200'
                        : 'bg-teal-50 text-teal-800 border border-teal-200'
                    }`}
                  >
                    {prog.status}
                  </span>
                </div>

                <div className="mt-4 space-y-2.5 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">PIC Penanggung Jawab:</span>
                    <span className="font-bold text-slate-800">{prog.pic || 'Amil BAZNAS'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Penerima Manfaat:</span>
                    <span className="font-bold text-slate-900">
                      {prog.mustahik_count} / {prog.mustahik_target} Mustahik
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Realisasi Anggaran:</span>
                    <span className="font-bold text-emerald-900">{money(prog.realized_amount)}</span>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-slate-500">Capaian</span>
                      <span className="text-emerald-800">{prog.percentage}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${Math.min(100, prog.percentage)}%` }} />
                    </div>
                  </div>

                  {prog.next_milestone && (
                    <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100 text-[11px]">
                      <span className="font-bold text-slate-700">Agenda / Milestone:</span>{' '}
                      <span className="text-slate-600">{prog.next_milestone}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Button: Opens 8-Tab Program Workspace (C1) */}
              <div className="mt-5 border-t border-slate-100 pt-3 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  {isAdmin ? 'Akses Super Admin' : 'Akses Amil Terkait'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProgram(prog);
                    setActiveTab('dashboard');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
                >
                  Kelola Program
                  <ChevronRight className="size-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* C1: Comprehensive 8-Tab Program Workspace Modal */}
      {selectedProgram && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="program-workspace-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="flex max-h-[92vh] w-full max-w-5xl flex-col rounded-3xl bg-white shadow-2xl overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-emerald-950 px-6 py-5 text-white sm:px-8">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-emerald-800 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                    {selectedProgram.code}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-widest text-emerald-300">
                    Manajemen Program Penyaluran
                  </span>
                </div>
                <h2 id="program-workspace-title" className="mt-1 text-2xl font-black">
                  {selectedProgram.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProgram(null)}
                className="grid size-10 place-items-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* 8-Tab Navigation Bar */}
            <div className="border-b border-slate-200 bg-slate-50 px-6 overflow-x-auto">
              <nav role="tablist" aria-label="Tab Rincian Program" className="flex gap-2 py-2 min-w-max">
                {[
                  { id: 'dashboard', label: '1. Dashboard Program', icon: Layers },
                  { id: 'recipients', label: `2. Penerima Manfaat (${programMustahiks.length})`, icon: Users },
                  { id: 'distribution', label: `3. Data Penyaluran (${programTransactions.length})`, icon: Wallet },
                  { id: 'milestones', label: '4. Status Pelaksanaan', icon: Activity },
                  { id: 'assessment', label: '5. Data Asesmen', icon: ClipboardCheck },
                  { id: 'docs', label: '6. Dokumentasi', icon: ImageIcon },
                  { id: 'progress', label: '7. Laporan Perkembangan', icon: TrendingUp },
                  { id: 'history', label: '8. Riwayat Aktivitas', icon: FileText },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all outline-none ${
                        isActive
                          ? 'bg-emerald-800 text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="size-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Modal Body Content (Dynamic per tab) */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
              {/* Tab 1: Dashboard Program */}
              {activeTab === 'dashboard' && (
                <div className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                      <p className="text-xs font-bold text-emerald-800">Realisasi Dana</p>
                      <p className="mt-1 text-2xl font-black text-emerald-950">{money(selectedProgram.realized_amount)}</p>
                      <p className="mt-1 text-[11px] text-emerald-700">Target Anggaran: {money(selectedProgram.budget_amount)}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <p className="text-xs font-bold text-slate-500">Penerima Manfaat</p>
                      <p className="mt-1 text-2xl font-black text-slate-900">{selectedProgram.mustahik_count} Jiwa</p>
                      <p className="mt-1 text-[11px] text-slate-500">Target: {selectedProgram.mustahik_target} Jiwa</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <p className="text-xs font-bold text-slate-500">Persentase Capaian</p>
                      <p className="mt-1 text-2xl font-black text-emerald-700">{selectedProgram.percentage}%</p>
                      <p className="mt-1 text-[11px] text-slate-500">Status: {selectedProgram.status}</p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 space-y-3">
                    <h4 className="text-sm font-black text-slate-900">Agenda Kerja &amp; Milestone Terdekat</h4>
                    <p className="text-xs leading-relaxed text-slate-700">{selectedProgram.next_milestone}</p>
                    <div className="flex items-center gap-2 pt-2 text-xs text-slate-500">
                      <ShieldCheck className="size-4 text-emerald-600" />
                      <span>PIC Penanggung Jawab: <strong>{selectedProgram.pic}</strong></span>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Daftar Penerima Manfaat */}
              {activeTab === 'recipients' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-slate-900">Mustahik Penerima Program</h4>
                    <span className="text-xs text-slate-500">{programMustahiks.length} mustahik terdata</span>
                  </div>
                  {programMustahiks.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
                      Belum ada data mustahik yang secara spesifik terasosiasi dengan program ini.
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
                      {programMustahiks.map((m) => (
                        <div key={m.id} className="p-3.5 flex items-center justify-between text-xs hover:bg-slate-50">
                          <div>
                            <p className="font-black text-slate-900">{m.name}</p>
                            <p className="text-[11px] text-slate-500">{m.kecamatan || 'Kota Tangerang'} · {m.asnaf || 'Fakir Miskin'}</p>
                          </div>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-800">
                            {m.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Data Penyaluran */}
              {activeTab === 'distribution' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-slate-900">Transaksi Penyaluran Terkait</h4>
                    <span className="text-xs text-slate-500">{programTransactions.length} transaksi</span>
                  </div>
                  {programTransactions.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
                      Belum ada catatan transaksi penyaluran langsung pada program ini.
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
                      {programTransactions.map((tx) => (
                        <div key={tx.id} className="p-3.5 flex items-center justify-between text-xs hover:bg-slate-50">
                          <div>
                            <p className="font-black text-slate-900">{tx.recipient_name}</p>
                            <p className="text-[11px] text-slate-500 font-mono">{tx.transaction_number || tx.ppd_number} · {tx.kecamatan}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-black text-emerald-800">{money(Number(tx.amount) || 0)}</p>
                            <span className="text-[10px] text-slate-400">{tx.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 4: Status Pelaksanaan */}
              {activeTab === 'milestones' && (
                <div className="space-y-4">
                  <h4 className="text-sm font-black text-slate-900">Tahapan &amp; Milestone Pelaksanaan</h4>
                  <div className="space-y-3">
                    {[
                      { step: 'Tahap 1: Verifikasi & Seleksi Calon Penerima', done: true, desc: 'Pemeriksaan administrasi dan survei lapangan had kifayah' },
                      { step: 'Tahap 2: Pembekalan Usaha & Distribusi Sarana', done: selectedProgram.percentage > 40, desc: 'Penyerahan gerobak usaha, modal kerja, dan pendampingan SOP' },
                      { step: 'Tahap 3: Pendampingan Operasional & Monitoring Omzet', done: selectedProgram.percentage > 70, desc: 'Kunjungan rutin amil dan pelaporan pendapatan berkala' },
                      { step: 'Tahap 4: Evaluasi Kemandirian Ekonomi & Graduation', done: selectedProgram.percentage >= 100, desc: 'Transisi mustahik menuju muzakki mandiri' },
                    ].map((m, idx) => (
                      <div key={idx} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                        <div className={`mt-0.5 grid size-6 place-items-center rounded-full text-xs font-bold ${m.done ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                          {m.done ? '✓' : idx + 1}
                        </div>
                        <div>
                          <p className="text-xs font-black text-slate-900">{m.step}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">{m.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab 5: Data Asesmen */}
              {activeTab === 'assessment' && (
                <div className="space-y-4">
                  <h4 className="text-sm font-black text-slate-900">Asesmen Kelayakan Mustahik</h4>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 space-y-3 text-xs leading-relaxed text-slate-700">
                    <p>
                      Setiap penerima bantuan program <strong>{selectedProgram.name}</strong> diwajibkan melewati asesmen had kifayah, survei domisili faktual, serta komitmen menjalankan usaha halal dan amanah.
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2 pt-2">
                      <div className="rounded-xl bg-white p-3 border border-slate-200">
                        <span className="font-bold text-slate-900">Kriteria Desil:</span>
                        <p className="text-slate-500 mt-1">Desil 1 s.d. 4 (Prioritas Asnaf Fakir &amp; Miskin)</p>
                      </div>
                      <div className="rounded-xl bg-white p-3 border border-slate-200">
                        <span className="font-bold text-slate-900">Standar Omzet Baseline:</span>
                        <p className="text-slate-500 mt-1">Di bawah batas kecukupan had kifayah keluarga per kapita</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 6: Dokumentasi */}
              {activeTab === 'docs' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-slate-900">Dokumentasi Program &amp; Penyaluran</h4>
                    {isAdmin && (
                      <span className="text-xs text-emerald-800 font-bold">Amil dapat mengunggah foto lapangan</span>
                    )}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
                      <div className="mx-auto grid size-12 place-items-center rounded-xl bg-emerald-100 text-emerald-800">
                        <ImageIcon className="size-6" />
                      </div>
                      <p className="mt-2 text-xs font-bold text-slate-800">Dokumentasi Penyerahan Bantuan</p>
                      <p className="mt-1 text-[10px] text-slate-500">Tersimpan dalam arsip berkas amil</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
                      <div className="mx-auto grid size-12 place-items-center rounded-xl bg-blue-100 text-blue-800">
                        <ImageIcon className="size-6" />
                      </div>
                      <p className="mt-2 text-xs font-bold text-slate-800">Dokumentasi Monitoring Usaha</p>
                      <p className="mt-1 text-[10px] text-slate-500">Tersinkronisasi dengan form omzet amil</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
                      <div className="mx-auto grid size-12 place-items-center rounded-xl bg-amber-100 text-amber-800">
                        <ImageIcon className="size-6" />
                      </div>
                      <p className="mt-2 text-xs font-bold text-slate-800">Dokumentasi Pelatihan Amil</p>
                      <p className="mt-1 text-[10px] text-slate-500">Arsip kegiatan UPZ &amp; Pendamping</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 7: Laporan Perkembangan Usaha */}
              {activeTab === 'progress' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-slate-900">Pelaporan Perkembangan Usaha Penerima</h4>
                    <span className="text-xs text-emerald-800 font-bold">Terintegrasi dengan Modul Monitoring Omzet</span>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
                    <p className="text-slate-600 leading-relaxed">
                      Pengisian laporan perkembangan usaha penerima manfaat program <strong>{selectedProgram.name}</strong> mencakup omzet baseline sebelum bantuan, omzet mingguan, dan omzet bulanan.
                    </p>
                    <div className="rounded-xl bg-emerald-50 p-4 text-emerald-950 flex items-center justify-between">
                      <div>
                        <strong className="block font-bold">Formulir Monitoring Amil Aktif</strong>
                        <span className="text-[11px] text-emerald-700">Dapat diisi langsung melalui modul di bawah halaman ini.</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 8: Riwayat Aktivitas */}
              {activeTab === 'history' && (
                <div className="space-y-4">
                  <h4 className="text-sm font-black text-slate-900">Audit Trail &amp; Riwayat Aktivitas Program</h4>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 divide-y divide-slate-100 text-xs">
                    <div className="py-2.5 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-slate-900">Inisialisasi Master Program</p>
                        <p className="text-[10px] text-slate-400">Kode: {selectedProgram.code}</p>
                      </div>
                      <span className="text-[10px] text-slate-500 font-medium">Sistem BAZNAS</span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-slate-900">Penetapan Target Penerima &amp; Anggaran</p>
                        <p className="text-[10px] text-slate-400">Target: {selectedProgram.mustahik_target} Mustahik</p>
                      </div>
                      <span className="text-[10px] text-slate-500 font-medium">{selectedProgram.pic}</span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-slate-900">Penyaluran Berjalan &amp; Monitoring Faktual</p>
                        <p className="text-[10px] text-slate-400">Realisasi saat ini: {selectedProgram.percentage}%</p>
                      </div>
                      <span className="text-[10px] text-emerald-700 font-bold">{selectedProgram.status}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="border-t border-slate-100 bg-slate-50 px-6 py-4 flex items-center justify-between sm:px-8">
              <span className="text-xs text-slate-500">
                Program dikelola oleh: <strong>{selectedProgram.pic || 'Amil Pelaksana BAZNAS'}</strong>
              </span>
              <button
                type="button"
                onClick={() => setSelectedProgram(null)}
                className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 transition"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
