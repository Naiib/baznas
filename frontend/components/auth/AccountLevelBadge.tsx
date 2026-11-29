'use client';

import { useState } from 'react';
import { Shield, HelpCircle } from 'lucide-react';
import { getAccountLevelDetails } from './access';
import { AccountDetailsModal } from './AccountDetailsModal';
import type { CurrentUser } from '@/lib/api/types';

interface AccountLevelBadgeProps {
  user?: CurrentUser | null;
  onOpenGuide?: () => void;
  className?: string;
  compact?: boolean;
}

export function AccountLevelBadge({
  user,
  onOpenGuide,
  className = '',
  compact = false,
}: AccountLevelBadgeProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const details = getAccountLevelDetails(user?.level, user?.role, user?.division);

  return (
    <>
      <div className={`items-center gap-1.5 ${className.includes('flex') || className.includes('hidden') || className.includes('block') ? className : `inline-flex ${className}`}`}>
        <button
          type="button"
          onClick={() => setDetailsOpen(true)}
          className={`inline-flex items-center gap-1.5 rounded-lg border font-bold shadow-2xs transition-colors hover:brightness-95 cursor-pointer outline-none focus:outline-none ring-0 ${
            details.badgeColors.bg
          } ${details.badgeColors.text} ${details.badgeColors.border} ${
            compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
          }`}
          title="Klik untuk melihat rincian akun, jenis, email, dan wewenang"
          aria-label={`Rincian akun ${details.badgeLabel}`}
        >
          <Shield className="size-3 shrink-0" />
          <span>{details.badgeLabel}</span>
        </button>

        {onOpenGuide && (
          <button
            type="button"
            onClick={onOpenGuide}
            aria-label="Lihat panduan tingkatan akun & hak akses"
            title="Lihat rincian fungsi & wewenang level akun ini"
            className="rounded-full p-0.5 text-zinc-400 hover:text-emerald-700 hover:bg-emerald-50 transition cursor-pointer"
          >
            <HelpCircle className="size-3.5" />
          </button>
        )}
      </div>

      <AccountDetailsModal
        user={user}
        isOpen={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        onOpenGuide={onOpenGuide}
      />
    </>
  );
}
