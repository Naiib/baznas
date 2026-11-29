'use client';

import { usePathname } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { normalizeAccessActor } from '@/components/auth/access';

/** Keep legacy/global views closed while allowing the transaction view whose API is assignment-scoped. */
export function PenyaluranScopeGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const actor = normalizeAccessActor(user);
  const hasSystemCapability = Boolean(user?.capabilities?.includes('*:system:manage') || user?.capabilities?.includes('keuangan:system:manage'));
  const financeManager = actor.role === 'keuangan' && actor.level === 'manager';
  const pimpinanOnlyRoute = ['/penyaluran/pengaturan', '/penyaluran/mustahik', '/penyaluran/mustahik/dokumen'].includes(pathname);
  if (financeManager) {
    if (hasSystemCapability && pathname === '/penyaluran/pengaturan') return <>{children}</>;
    return <AccessDenied />;
  }
  // normalizeAccessActor treats every manager as a leader. Keep non-finance
  // managers out of RKAT/COA even when they visit the URL directly.
  if (actor.level === 'manager' && pathname === '/penyaluran/pengaturan') return <AccessDenied />;
  if ((actor.level === 'audit' || actor.role === 'audit') && pathname === '/penyaluran/audit') return <>{children}</>;
  if ((actor.level === 'pimpinan' || actor.role === 'pimpinan') && !pimpinanOnlyRoute) return <AccessDenied />;
  if (actor.isAdmin || actor.isLeader || pathname === '/penyaluran/tugas' || pathname === '/penyaluran/data') return <>{children}</>;
  if (pathname === '/penyaluran/pengaturan' && hasSystemCapability) return <>{children}</>;
  return <AccessDenied />;
}

function AccessDenied() {
  return <main className="mx-auto mt-12 max-w-2xl rounded-3xl border border-amber-200 bg-amber-50 p-6 text-center"><h1 className="text-lg font-black text-amber-950">Data menunggu pembatasan penugasan</h1><p className="mt-2 text-sm leading-6 text-amber-900">Anda tidak memiliki akses ke ruang kerja ini. Hak akses halaman mengikuti role dan capability akun.</p></main>;
}
