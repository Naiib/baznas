import { RequireAuth } from '@/components/auth/RequireAuth';
import { DataPenyaluranWorkspace } from '@/components/penyaluran/data/DataPenyaluranWorkspace';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Data Penyaluran | BAZNAS' };

export default function DataPenyaluranPage() {
  return <RequireAuth allowedRoles={['admin', 'penyaluran', 'surveyor']}><DataPenyaluranWorkspace /></RequireAuth>;
}
