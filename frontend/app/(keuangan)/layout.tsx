import { ReactNode } from 'react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { KeuanganTopNav } from '@/components/keuangan/KeuanganTopNav';

export default function KeuanganLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth allowedRoles={['admin', 'keuangan', 'pimpinan', 'audit']}>
      <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans">
        <KeuanganTopNav />
        <main className="flex-1 w-full max-w-[1920px] mx-auto p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </RequireAuth>
  );
}
