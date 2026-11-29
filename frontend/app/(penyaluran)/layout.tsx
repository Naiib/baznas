import { RequireAuth } from '@/components/auth/RequireAuth';
import { PenyaluranShell } from '@/components/penyaluran/PenyaluranShell';
import { PenyaluranScopeGuard } from '@/components/penyaluran/PenyaluranScopeGuard';

export default function PenyaluranLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RequireAuth allowedRoles={['admin', 'penyaluran', 'surveyor', 'pimpinan', 'audit']} allowedCapabilities={['*:system:manage', 'keuangan:system:manage']}>
      <PenyaluranShell><PenyaluranScopeGuard>{children}</PenyaluranScopeGuard></PenyaluranShell>
    </RequireAuth>
  );
}
