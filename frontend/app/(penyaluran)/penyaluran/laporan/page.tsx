import { RequireAuth } from '@/components/auth/RequireAuth';
import { LaporanPenyaluranWorkspace } from '@/components/penyaluran/laporan/LaporanPenyaluranWorkspace';
import { OperationalReportSummary } from '@/components/penyaluran/laporan/OperationalReportSummary';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Laporan Penyaluran',
};

export default function LaporanPage() {
  return (
    <RequireAuth allowedRoles={['admin', 'penyaluran', 'surveyor']}>
      <><OperationalReportSummary /><LaporanPenyaluranWorkspace /></>
    </RequireAuth>
  );
}
