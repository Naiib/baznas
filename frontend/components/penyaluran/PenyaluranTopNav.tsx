'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ClipboardCheck, ExternalLink, FileDown, FileText, Globe, LogOut, Menu, Settings2, ShieldCheck, WalletCards, X, Sliders } from 'lucide-react';
import { useState } from 'react';
import { PENYALURAN_NAV_ITEMS } from './penyaluran-nav';
import { useAuth } from '../auth/AuthProvider';
import { getAccountLevelLabel, normalizeAccessActor } from '../auth/access';
import { ExportPDFModal } from './ExportPDFModal';
import { ModuleSwitcher } from '../auth/ModuleSwitcher';
import { NotificationBell } from '../notifications/NotificationBell';
import { AccountLevelBadge } from '../auth/AccountLevelBadge';
import { AccountLevelGuideModal } from '../auth/AccountLevelGuideModal';

export function PenyaluranTopNav() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const userName = user?.name || 'Amil Penyaluran';
  const initials = userName.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const actor = normalizeAccessActor(user);
  const divisionLabel = user?.division || (actor.role === 'keuangan' ? 'Divisi Keuangan' : 'Bidang Penyaluran');
  const canManageSystem = actor.isAdmin || actor.level === 'pimpinan' || actor.level === 'super_admin' || Boolean(user?.capabilities?.includes('*:system:manage') || user?.capabilities?.includes('keuangan:system:manage'));
  const navItems = PENYALURAN_NAV_ITEMS;

  const renderLinks = (mobile = false) => navItems.map((item) => {
    const Icon = item.icon;
    const active = item.exact ? pathname === item.href : pathname.startsWith(item.href || '');
    return <Link key={item.id} href={item.href!} onClick={() => setMobileOpen(false)} aria-current={active ? 'page' : undefined} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${active ? 'bg-emerald-50 text-emerald-800' : 'text-zinc-700 hover:bg-zinc-100'} ${mobile ? 'w-full py-3' : 'whitespace-nowrap'}`}><Icon className="size-4 shrink-0" />{item.label}</Link>;
  });

  return <>
    <header className="sticky top-0 z-40 border-b border-[#e5e7eb] bg-white">
      <div className="mx-auto flex min-h-16 max-w-[1920px] items-center justify-between gap-2 px-3 sm:px-6">
        <Link href="/penyaluran" className="flex shrink-0 items-center gap-2" aria-label="BAZNAS Kota Tangerang — Beranda Penyaluran">
          <span className="grid size-9 shrink-0 place-items-center overflow-hidden">
            <img src="/baznas-logo.png" alt="Logo resmi BAZNAS" className="size-full object-contain" />
          </span>
          <span className="flex flex-col leading-none">
            <strong className="text-xs font-black tracking-tight text-zinc-900">BAZNAS</strong>
            <small className="mt-0.5 text-[8px] sm:text-[9px] font-bold tracking-[0.1em] text-emerald-800">KOTA TANGERANG</small>
          </span>
        </Link>
        <nav aria-label="Navigasi utama" className="hidden items-center justify-center gap-1.5 lg:flex">
          {renderLinks()}
          <span className="h-5 w-px bg-zinc-200 mx-1" aria-hidden="true" />
          <Link
            href="/penyaluran/peta"
            aria-current={pathname.startsWith('/penyaluran/peta') ? 'page' : undefined}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              pathname.startsWith('/penyaluran/peta')
                ? 'bg-emerald-50 text-emerald-800 font-bold'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
          >
            <Globe className="size-3.5 text-emerald-700" />
            <span>Peta Sebaran</span>
          </Link>
          <Link
            href="/portal-mustahik"
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition"
          >
            <ExternalLink className="size-3.5 text-emerald-700" />
            <span>Portal Mustahik</span>
          </Link>
        </nav>
        <div className="relative flex items-center gap-1.5 sm:gap-3">
          {canManageSystem && (
            <Link
              href="/penyaluran/pengaturan"
              className="hidden xl:inline-flex items-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50/90 px-2.5 py-1.5 text-xs font-extrabold text-purple-900 hover:bg-purple-100 hover:border-purple-300 transition-colors shadow-2xs"
              title="Menu Super Admin: Manajemen RKAT & COA PKP"
            >
              <Sliders className="size-3.5 text-purple-700" />
              <span>Super Admin: RKAT &amp; COA</span>
            </Link>
          )}
          <AccountLevelBadge user={user} onOpenGuide={() => setGuideOpen(true)} className="hidden lg:inline-flex" compact />
          <button type="button" aria-label={mobileOpen ? 'Tutup navigasi' : 'Buka navigasi'} aria-expanded={mobileOpen} onClick={() => setMobileOpen(!mobileOpen)} className="grid size-9 sm:size-10 place-items-center rounded-lg border border-zinc-200 text-zinc-700 lg:hidden">{mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}</button>
          <NotificationBell />
          <ModuleSwitcher user={user} currentModule="penyaluran" />
          <button
            type="button"
            aria-label="Profil amil"
            aria-haspopup="menu"
            aria-expanded={profileOpen}
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex size-9 items-center justify-center rounded-full ring-2 ring-emerald-700/20 hover:ring-emerald-700 transition cursor-pointer"
          >
            {user?.avatar ? (
              <img src={user.avatar} alt={userName} className="size-8 rounded-full object-cover shadow-xs" />
            ) : (
              <span className="grid size-8 place-items-center rounded-full bg-emerald-700 text-xs font-bold text-white shadow-xs">
                {initials || 'AP'}
              </span>
            )}
          </button>
          {profileOpen && <div role="menu" className="absolute right-0 top-[calc(100%+8px)] z-50 w-64 rounded-xl border border-zinc-200 bg-white p-2 shadow-lg"><div className="border-b border-zinc-100 px-3 py-2.5"><p className="text-xs font-bold text-zinc-900">{userName}</p><p className="mt-0.5 truncate text-[11px] font-mono text-zinc-500">{user?.email || 'amil@baznas.go.id'}</p><div className="mt-2 flex flex-col gap-1"><span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-800 border border-emerald-200/60"><ShieldCheck className="size-3 text-emerald-600" />{getAccountLevelLabel(user?.level, user?.role)}</span><span className="inline-flex items-center rounded-md bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 border border-slate-200/60">{divisionLabel}</span></div></div><div className="py-1 border-b border-zinc-100"><button type="button" role="menuitem" onClick={() => { setProfileOpen(false); setGuideOpen(true); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50 cursor-pointer"><ShieldCheck className="size-4 text-emerald-600" />Panduan Tingkatan Akun</button><Link href="/penyaluran/tugas" role="menuitem" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"><ClipboardCheck className="size-4 text-emerald-700" />Pusat Tugas Amil</Link><Link href="/penyaluran/transaksi" role="menuitem" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"><WalletCards className="size-4 text-emerald-700" />Jurnal Transaksi</Link><Link href="/penyaluran/laporan" role="menuitem" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"><FileText className="size-4 text-emerald-700" />Laporan Penyaluran</Link>{actor.role !== 'keuangan' && <button type="button" role="menuitem" onClick={() => { setProfileOpen(false); setExportOpen(true); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"><FileDown className="size-4 text-emerald-700" />Export PDF</button>}</div>{canManageSystem && <Link href="/penyaluran/pengaturan" role="menuitem" onClick={() => setProfileOpen(false)} className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"><Settings2 className="size-4 text-zinc-600" />Pengaturan</Link>}<button type="button" role="menuitem" onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"><LogOut className="size-4" />Keluar</button></div>}
        </div>
      </div>
      {mobileOpen && <nav aria-label="Navigasi mobile" className="border-t border-zinc-100 bg-white p-3 lg:hidden">{renderLinks(true)}{canManageSystem && <Link href="/penyaluran/pengaturan" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-bold text-purple-900 bg-purple-50 hover:bg-purple-100"><Sliders className="size-4 text-purple-700" />Super Admin: RKAT &amp; COA</Link>}<Link href="/penyaluran/peta" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"><Globe className="size-4 text-emerald-700" />Peta Sebaran</Link><Link href="/portal-mustahik" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"><ExternalLink className="size-4 text-emerald-700" />Portal Mustahik</Link>{actor.role !== 'keuangan' && <button type="button" onClick={() => { setExportOpen(true); setMobileOpen(false); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"><FileDown className="size-4" />Export PDF</button>}</nav>}
    </header>
    {exportOpen && <ExportPDFModal currentUser={user} onClose={() => setExportOpen(false)} />}
    {guideOpen && <AccountLevelGuideModal currentUser={user} onClose={() => setGuideOpen(false)} />}
  </>;
}
