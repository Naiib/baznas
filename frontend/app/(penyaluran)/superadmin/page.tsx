import { RequireAuth } from '@/components/auth/RequireAuth';
import { PengaturanWorkspace } from '@/components/penyaluran/pengaturan/PengaturanWorkspace';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Super Admin | RKAT & COA PKP BAZNAS' };

export default function SuperadminPage() {
  return (
    <RequireAuth allowedRoles={['admin', 'pimpinan']} allowedCapabilities={['*:system:manage']}>
      <div className="space-y-4">
        <div className="rounded-2xl border border-purple-200 bg-gradient-to-r from-purple-900 to-indigo-900 p-6 text-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="rounded-md bg-white/20 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-purple-200">
                Menu Khusus Super Administrator
              </span>
              <h1 className="mt-1 text-2xl font-black text-white">
                Ruang Kendali Super Admin: RKAT &amp; COA PKP
              </h1>
              <p className="mt-1 text-xs text-purple-200/90 max-w-2xl leading-relaxed">
                Pusat administrasi anggaran, penautan akun program RKAT ke Chart of Accounts (COA) divisi PKP (akuntansi), serta konfigurasi hak akses pengguna 6 level.
              </p>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-right text-xs">
              <span className="block font-bold text-white">Tata Kelola BAZNAS</span>
              <span className="block text-[11px] text-purple-200">PSAK 109 &amp; RKAT Terpadu</span>
            </div>
          </div>
        </div>
        <PengaturanWorkspace />
      </div>
    </RequireAuth>
  );
}
