'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeftRight, ChevronDown, ExternalLink, Globe, Landmark, Layers, Users, Sliders } from 'lucide-react';
import type { CurrentUser } from '@/lib/api/types';
import { canReviewBothModules } from './module-access';
import { normalizeAccessActor } from './access';
import { getPortalUrl } from '@/lib/portal';

export function ModuleSwitcher({ user, currentModule }: { user: CurrentUser | null; currentModule: 'penyaluran' | 'penerimaan' | 'keuangan' }) {
  const [open, setOpen] = useState(false);
  if (!canReviewBothModules(user)) return null;
  const actor = normalizeAccessActor(user);
  const isAdmin = actor.isAdmin || user?.level === 'super_admin' || Boolean(user?.capabilities?.includes('*:system:manage'));

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Mode peninjau: pindah modul"
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-10 items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-600"
      >
        <ArrowLeftRight className="size-4 shrink-0" />
        <span className="hidden whitespace-nowrap sm:inline">Mode peninjau</span>
        <ChevronDown className={`size-3 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <nav aria-label="Pindah modul" className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-zinc-200 bg-white p-2 shadow-xl">
          <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500">4 Modul &amp; Peran BAZNAS</p>
          
          <Link
            href="/penyaluran"
            aria-label="Penyaluran"
            aria-current={currentModule === 'penyaluran' ? 'page' : undefined}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold ${
              currentModule === 'penyaluran' ? 'bg-emerald-50 text-emerald-800 font-bold' : 'text-zinc-700 hover:bg-zinc-50'
            }`}
          >
            <Layers className="size-4 text-emerald-600 shrink-0" />
            <div>
              <span className="block font-bold">Penyaluran</span>
              <span className="block text-[10px] text-zinc-400">Data Mustahik &amp; Program 5 Pilar</span>
            </div>
          </Link>
          
          <Link
            href="/penerimaan"
            aria-label="Penerimaan"
            aria-current={currentModule === 'penerimaan' ? 'page' : undefined}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold ${
              currentModule === 'penerimaan' ? 'bg-emerald-50 text-emerald-800 font-bold' : 'text-zinc-700 hover:bg-zinc-50'
            }`}
          >
            <Users className="size-4 text-emerald-600 shrink-0" />
            <div>
              <span className="block font-bold">Penerimaan</span>
              <span className="block text-[10px] text-zinc-400">Muzakki &amp; Transaksi ZIS</span>
            </div>
          </Link>
          
          <Link
            href="/keuangan"
            aria-label="Keuangan"
            aria-current={currentModule === 'keuangan' ? 'page' : undefined}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold ${
              currentModule === 'keuangan' ? 'bg-emerald-50 text-emerald-800 font-bold' : 'text-zinc-700 hover:bg-zinc-50'
            }`}
          >
            <Landmark className="size-4 text-emerald-600 shrink-0" />
            <div>
              <span className="block font-bold">Keuangan</span>
              <span className="block text-[10px] text-zinc-400">Pencairan PPD &amp; Realisasi Anggaran</span>
            </div>
          </Link>
          
          <div className="my-1 border-t border-zinc-100" />

          {isAdmin && (
            <>
              <Link
                href="/penyaluran/pengaturan"
                aria-label="Super Admin RKAT & COA"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-purple-900 bg-purple-50/70 hover:bg-purple-100 transition-colors"
              >
                <Sliders className="size-4 text-purple-700 shrink-0" />
                <div>
                  <span className="block font-bold">5. Super Admin (RKAT &amp; COA)</span>
                  <span className="block text-[10px] text-purple-600">Master RKAT, Pemetaan COA PKP &amp; Akun</span>
                </div>
              </Link>
              <div className="my-1 border-t border-zinc-100" />
            </>
          )}

          <Link
            href={getPortalUrl()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold text-emerald-800 bg-emerald-50/60 hover:bg-emerald-100/70 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Globe className="size-4 text-emerald-700 shrink-0" />
              <div>
                <span className="block font-bold">4. Portal Mustahik</span>
                <span className="block text-[10px] text-emerald-600">Layanan Publik &amp; Permohonan Bantuan</span>
              </div>
            </div>
            <ExternalLink className="size-3.5 text-emerald-600 shrink-0" />
          </Link>
          <p className="px-3 pb-1 pt-1 text-[9px] leading-relaxed text-zinc-400">Navigasi multi-peran administrator BAZNAS.</p>
        </nav>
      )}
    </div>
  );
}
