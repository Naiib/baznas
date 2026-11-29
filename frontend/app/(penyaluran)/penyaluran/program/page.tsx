import { RequireAuth } from '@/components/auth/RequireAuth';
import { ProgramManagementHub } from '@/components/penyaluran/program/ProgramManagementHub';
import { ProgramPilarWorkspace } from '@/components/penyaluran/program/ProgramPilarWorkspace';
import { BusinessProgressWorkspace } from '@/components/penyaluran/program/BusinessProgressWorkspace';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Manajemen Program Penyaluran | BAZNAS',
};

export default function ProgramPage() {
  return (
    <RequireAuth allowedRoles={['admin', 'penyaluran', 'surveyor']}>
      <div className="space-y-8 pb-12">
        <header className="rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-800 p-5 text-white shadow-lg sm:p-7 md:p-8">
          <p className="text-[11px] sm:text-xs font-black uppercase tracking-[0.16em] text-emerald-200">Manajemen &amp; Evaluasi Dampak</p>
          <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl md:text-4xl">Pengelolaan Program &amp; Inisiatif</h1>
          <p className="mt-2 max-w-2xl text-xs sm:text-sm leading-6 text-emerald-100 font-medium">
            Pusat manajemen program penyaluran (ZChicken, ZMart, 5 Pilar), ringkasan program aktif dan selesai, serta monitoring perkembangan usaha mustahik.
          </p>
        </header>

        {/* Section C1 & C2: Program Hub & Summary Cards */}
        <ProgramManagementHub />

        {/* Section C3: Business Progress & Turnover Tracking */}
        <BusinessProgressWorkspace />

        {/* 5 Pilar Detailed Breakdown */}
        <ProgramPilarWorkspace />
      </div>
    </RequireAuth>
  );
}
