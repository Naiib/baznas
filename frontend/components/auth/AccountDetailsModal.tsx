'use client';

import React from 'react';
import {
  X,
  Shield,
  ShieldCheck,
  User,
  Mail,
  Building2,
  CheckCircle2,
  Lock,
  ArrowRight,
  Sparkles,
  KeyRound
} from 'lucide-react';
import { getAccountLevelDetails, getAccountLevelLabel } from './access';
import type { CurrentUser } from '@/lib/api/types';

interface AccountDetailsModalProps {
  user?: CurrentUser | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenGuide?: () => void;
}

export function AccountDetailsModal({
  user,
  isOpen,
  onClose,
  onOpenGuide,
}: AccountDetailsModalProps) {
  if (!isOpen) return null;

  const details = getAccountLevelDetails(user?.level, user?.role, user?.division);
  const userName = user?.name || 'Amil Penyaluran BAZNAS';
  const userEmail = user?.email || 'amil@baznas.go.id';
  const divisionLabel = user?.division || 'Bidang Penyaluran & Pendistribusian';
  const roleName = details.roleTitle;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-details-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-zinc-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs">
              <ShieldCheck className="size-6 text-emerald-700" />
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700">
                Informasi &amp; Profil Akun
              </span>
              <h2 id="account-details-title" className="text-lg font-black text-zinc-950">
                Rincian Akun Amil
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup rincian akun"
            className="rounded-xl p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition cursor-pointer"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* User Identity Card */}
        <div className="rounded-2xl border border-zinc-200 bg-gradient-to-br from-zinc-50 to-emerald-50/30 p-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-full bg-emerald-700 text-sm font-bold text-white shadow-xs">
              {userName.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black text-zinc-950 leading-tight truncate">{userName}</p>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-zinc-600">
                <Mail className="size-3.5 text-zinc-400 shrink-0" />
                <span className="font-mono truncate">{userEmail}</span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
              <CheckCircle2 className="size-3 text-emerald-700" />
              Aktif
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-200/70 text-xs">
            <div className="rounded-xl bg-white p-2.5 border border-zinc-100">
              <span className="text-[10px] font-semibold text-zinc-500 block">Tingkatan Akun</span>
              <span className="mt-0.5 font-black text-emerald-900 flex items-center gap-1">
                <Shield className="size-3 text-emerald-700" />
                Level {details.levelNumber} · {details.levelCode.toUpperCase()}
              </span>
            </div>
            <div className="rounded-xl bg-white p-2.5 border border-zinc-100">
              <span className="text-[10px] font-semibold text-zinc-500 block">Jenis / Peran</span>
              <span className="mt-0.5 font-black text-zinc-900 truncate block">
                {roleName}
              </span>
            </div>
          </div>
        </div>

        {/* Division & Department */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-800">
            <Building2 className="size-4 text-emerald-700" />
            <span>Divisi &amp; Unit Operasional</span>
          </div>
          <p className="text-xs font-semibold text-zinc-700 pl-6">{divisionLabel}</p>
          <p className="text-[11px] text-zinc-500 pl-6 leading-relaxed">
            {details.description}
          </p>
        </div>

        {/* Key Powers & Scope */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Kewenangan Utama Level Ini
          </span>
          <ul className="space-y-1.5">
            {details.powers.slice(0, 3).map((power, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs text-zinc-700">
                <CheckCircle2 className="size-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{power}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-3 border-t border-zinc-100">
          {onOpenGuide && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenGuide();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950 underline cursor-pointer"
            >
              <span>Lihat Matriks 6 Tingkatan Akun</span>
              <ArrowRight className="size-3" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-900 transition shadow-xs cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
