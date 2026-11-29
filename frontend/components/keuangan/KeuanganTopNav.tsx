'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import { ChevronDown, ExternalLink, Globe, LogOut, Menu, Settings2, ShieldCheck, X, Wallet, ArrowLeftRight, Sliders } from 'lucide-react';
import { KEUANGAN_NAV_ITEMS } from './keuangan-nav';
import { useAuth } from '../auth/AuthProvider';
import { canAccessActor, getAccountLevelLabel, normalizeAccessActor } from '../auth/access';
import { ModuleSwitcher } from '../auth/ModuleSwitcher';
import { NotificationBell } from '../notifications/NotificationBell';
import { AccountLevelBadge } from '../auth/AccountLevelBadge';
import { AccountLevelGuideModal } from '../auth/AccountLevelGuideModal';

export function KeuanganTopNav() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!profileOpen) return;
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [profileOpen]);

  const actor = normalizeAccessActor(user);
  const userName = user?.name || 'Amil Keuangan';
  const divisionLabel = user?.division || 'Divisi Keuangan & PKP';
  const initials = userName
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur-xs font-sans">
      <div className="mx-auto grid min-h-16 max-w-[1920px] grid-cols-[1fr_auto] items-center gap-3 px-4 sm:px-6 lg:grid-cols-[auto_1fr_auto]">
        {/* Brand Logo & Organization */}
        <Link
          href="/keuangan"
          aria-label="BAZNAS Kota Tangerang — Beranda Keuangan"
          className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-800 to-teal-900 text-white font-black text-xs shadow-xs">
            BZ
          </div>
          <div className="min-w-0">
            <span className="block truncate text-sm font-extrabold tracking-tight text-zinc-900 leading-tight">
              BAZNAS KOTA TANGERANG
            </span>
            <span className="block truncate text-[11px] font-bold text-emerald-800 tracking-wide uppercase">
              Divisi Keuangan
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav
          aria-label="Navigasi Utama Keuangan"
          className="hidden items-center justify-center gap-1 lg:flex"
        >
          {KEUANGAN_NAV_ITEMS.map((item) => {
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`relative rounded-lg px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  active
                    ? 'text-emerald-950 font-extrabold bg-emerald-50/80 shadow-xs'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >
                {item.name}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 -bottom-2 h-0.5 rounded-full bg-emerald-800"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Section: Notification, Module Switcher & User Profile */}
        <div className="flex items-center justify-end gap-2 sm:gap-3">
          {actor.isAdmin && (
            <Link
              href="/penyaluran/pengaturan"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50/90 px-2.5 py-1.5 text-xs font-extrabold text-purple-900 hover:bg-purple-100 hover:border-purple-300 transition-colors shadow-2xs"
              title="Menu Super Admin: Manajemen RKAT & COA PKP"
            >
              <Sliders className="size-3.5 text-purple-700" />
              <span>Super Admin: RKAT &amp; COA</span>
            </Link>
          )}

          {/* Notification Bell */}
          <NotificationBell />

          {/* Module Switcher (Penerimaan / Penyaluran / Keuangan) */}
          <ModuleSwitcher user={user} currentModule="keuangan" />

          {/* Account Level Badge */}
          <AccountLevelBadge user={user} onOpenGuide={() => setGuideOpen(true)} className="hidden md:inline-flex" compact />

          {/* User Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              aria-label={`Menu profil untuk ${userName}`}
              className="flex size-9 items-center justify-center rounded-full ring-2 ring-emerald-800/20 hover:ring-emerald-800 transition cursor-pointer"
            >
              <div
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-800 text-xs font-bold text-white shadow-xs"
              >
                {initials || 'AK'}
              </div>
            </button>

            {profileOpen && (
              <div
                role="menu"
                aria-label="Opsi profil amil"
                className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-zinc-200 bg-white p-2 shadow-xl animate-in fade-in zoom-in-95 duration-100 z-50"
              >
                <div className="border-b border-zinc-100 px-3 py-2.5">
                  <p className="truncate text-xs font-bold text-zinc-900">{userName}</p>
                  <p className="truncate text-[11px] text-zinc-500 font-mono">{user?.email || 'keuangan@baznas.id'}</p>
                  <div className="mt-2 flex flex-col gap-1">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-800 border border-emerald-200/60">
                      <ShieldCheck className="size-3 text-emerald-600" />
                      {getAccountLevelLabel(user?.level, user?.role)}
                    </span>
                    <span className="inline-flex items-center rounded-md bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 border border-slate-200/60">
                      {divisionLabel}
                    </span>
                  </div>
                </div>

                <div className="py-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      setGuideOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50 transition cursor-pointer"
                  >
                    <ShieldCheck className="size-3.5 text-emerald-600" />
                    Panduan Tingkatan Akun
                  </button>
                  <Link
                    href="/portal-mustahik"
                    target="_blank"
                    rel="noopener noreferrer"
                    role="menuitem"
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                  >
                    <span className="flex items-center gap-2">
                      <Globe className="size-3.5 text-zinc-400" />
                      Portal Mustahik
                    </span>
                    <ExternalLink className="size-3 text-zinc-400" />
                  </Link>
                </div>

                <div className="border-t border-zinc-100 pt-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => logout()}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 transition"
                  >
                    <LogOut className="size-3.5" />
                    Keluar Sistem
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Buka menu navigasi"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 lg:hidden"
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileOpen && (
        <div className="border-t border-zinc-200 bg-white p-4 shadow-lg lg:hidden">
          <nav aria-label="Navigasi Mobile Keuangan" className="grid gap-1">
            {KEUANGAN_NAV_ITEMS.map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl px-4 py-3 text-xs font-bold ${
                    active ? 'bg-emerald-950 text-white' : 'text-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
    {guideOpen && <AccountLevelGuideModal currentUser={user} onClose={() => setGuideOpen(false)} />}
  </>
  );
}
