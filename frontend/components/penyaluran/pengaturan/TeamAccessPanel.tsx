'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  ShieldCheck,
  UsersRound,
  Check,
  Search,
  Filter,
  Lock,
  Eye,
  PlusCircle,
  Edit2,
  FileCheck2,
  CheckCircle2,
  Trash2,
  RefreshCw,
  Building,
  UserCheck,
  AlertCircle
} from 'lucide-react';
import { api } from '@/lib/api/client';
import type { OperationalUser } from '@/lib/api/types';

const SIX_LEVELS = [
  { id: 'staff', label: 'Level 1: Staff', desc: 'Input data & tugas operasional' },
  { id: 'leader', label: 'Kepala Bagian', desc: 'Pemeriksaan & persetujuan' },
  { id: 'pic', label: 'Level 2: PIC', desc: 'Pemeriksaan & koordinasi teknis' },
  { id: 'manager', label: 'Level 3: Manager', desc: 'Pengelolaan & pemantauan divisi' },
  { id: 'audit', label: 'Level 4: Pelaksana & Audit', desc: 'Pemeriksaan kepatuhan & audit' },
  { id: 'pimpinan', label: 'Level 5: Pimpinan', desc: 'Eksekutif & laporan strategis' },
  { id: 'super_admin', label: 'Level 6: Super Admin', desc: 'Akses penuh seluruh modul sistem' },
];

const DIVISIONS = [
  { id: 'all', label: 'Semua Divisi' },
  { id: 'penerimaan', label: 'Divisi Penerimaan' },
  { id: 'penyaluran', label: 'Divisi Penyaluran' },
  { id: 'keuangan', label: 'Divisi Keuangan' },
  { id: 'audit', label: 'Divisi Audit / Pengawasan' },
];

const CAPABILITIES = [
  { key: 'view', label: 'Melihat Data (View)', icon: Eye },
  { key: 'create', label: 'Menambah Data (Create)', icon: PlusCircle },
  { key: 'edit', label: 'Mengubah Data (Edit)', icon: Edit2 },
  { key: 'verify', label: 'Memverifikasi (Verify)', icon: FileCheck2 },
  { key: 'approve', label: 'Menyetujui (Approve)', icon: CheckCircle2 },
  { key: 'delete', label: 'Menghapus (Delete)', icon: Trash2 },
];

export function TeamAccessPanel() {
  const [users, setUsers] = useState<OperationalUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [savingId, setSavingId] = useState<string | number | null>(null);
  const [divisionFilter, setDivisionFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<OperationalUser | null>(null);

  // Management State for Create, Edit, Delete (Level 1-5)
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    password: '',
    level: 'staff',
    division: 'Penyaluran',
  });

  const [editUser, setEditUser] = useState<OperationalUser | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    password: '',
    level: 'staff',
    division: 'Penyaluran',
    is_active: true,
  });

  const [deleteUserTarget, setDeleteUserTarget] = useState<OperationalUser | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getUsers();
      setUsers(res.data || []);
    } catch (err: any) {
      setError(err?.message || 'Gagal memuat daftar pengguna.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!createForm.name.trim() || !createForm.email.trim()) {
      setError('Nama dan email wajib diisi.');
      return;
    }
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await api.createUser({
        name: createForm.name.trim(),
        email: createForm.email.trim(),
        password: createForm.password.trim() || 'baznas123',
        level: createForm.level,
        division: createForm.division,
      });
      if (res.data) {
        setUsers((prev) => [...prev, res.data as OperationalUser]);
      }
      setSuccessMsg(`Akun amil ${createForm.name} berhasil ditambahkan.`);
      setCreateOpen(false);
      setCreateForm({ name: '', email: '', password: '', level: 'staff', division: 'Penyaluran' });
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      setError(err?.message || 'Gagal menambahkan akun amil baru.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditUser = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editUser) return;
    setSavingId(editUser.id);
    setError('');
    setSuccessMsg('');
    try {
      const payload: any = {
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        level: editForm.level,
        division: editForm.division,
        is_active: editForm.is_active,
      };
      if (editForm.password && editForm.password.trim().length >= 4) {
        payload.password = editForm.password.trim();
      }
      const res = await api.updateUser(editUser.id, payload);
      setUsers((current) =>
        current.map((u) => (u.id === editUser.id ? ({ ...u, ...(res.data || {}), ...payload } as OperationalUser) : u))
      );
      setSuccessMsg(`Profil akun amil ${editForm.name} berhasil diperbarui.`);
      setEditUser(null);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      setError(err?.message || 'Gagal memperbarui profil akun amil.');
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteUser = async (user: OperationalUser) => {
    setSavingId(user.id);
    setError('');
    setSuccessMsg('');
    try {
      await api.deleteUser(user.id);
      setUsers((current) => current.filter((u) => u.id !== user.id));
      setSuccessMsg(`Akun amil ${user.name} berhasil dihapus dari sistem.`);
      setDeleteUserTarget(null);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      setError(err?.message || 'Gagal menghapus akun amil.');
    } finally {
      setSavingId(null);
    }
  };

  const handleUpdate = async (
    userId: string | number,
    data: { level?: string; division?: string; capabilities?: string[] }
  ) => {
    setSavingId(userId);
    setError('');
    setSuccessMsg('');
    try {
      const res = await api.updateUserAccess(userId, data as any);
      setUsers((current) =>
        current.map((u) => (u.id === userId ? ({ ...u, ...(res.data || {}), ...data } as OperationalUser) : u))
      );
      if (selectedUser?.id === userId) {
        setSelectedUser((prev) => (prev ? ({ ...prev, ...data } as OperationalUser) : null));
      }
      setSuccessMsg('Hak akses dan level pengguna berhasil diperbarui.');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      setError(err?.message || 'Gagal memperbarui akses pengguna.');
    } finally {
      setSavingId(null);
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const uDiv = (u.division || u.role || '').toLowerCase();
      const matchDiv = divisionFilter === 'all' || uDiv.includes(divisionFilter);
      const matchSearch =
        !search.trim() ||
        [u.name, u.email, u.role, u.division, u.level]
          .join(' ')
          .toLowerCase()
          .includes(search.toLowerCase());
      return matchDiv && matchSearch;
    });
  }, [users, divisionFilter, search]);

  return (
    <section
      aria-label="Manajemen Level Akun dan Hak Akses BAZNAS"
      className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs font-sans"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 pb-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-800">
            <UsersRound className="size-5" />
          </span>
          <div>
            <h2 className="text-xl font-black text-slate-900">
              Akses tim Penyaluran
            </h2>
            <p className="mt-1 text-xs text-slate-500 max-w-2xl leading-relaxed">
              Konfigurasi 6 tingkatan pengguna (Staff s.d. Super Admin) lintas 3 divisi (Penerimaan, Penyaluran, Keuangan). Hak akses dikontrol pada level database dan backend.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-2xs cursor-pointer"
          >
            <PlusCircle className="size-3.5" />
            Tambah Akun Amil
          </button>
          <button
            type="button"
            onClick={fetchUsers}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
            Segarkan
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-bold text-rose-800">
          {error}
        </div>
      )}

      {successMsg && (
        <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-900">
          {successMsg}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email amil, atau role..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-xs outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto">
          <Filter className="size-3.5 text-slate-400 shrink-0" />
          {DIVISIONS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDivisionFilter(d.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                divisionFilter === d.id
                  ? 'bg-emerald-950 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                <th className="p-3.5">Akun Pengguna</th>
                <th className="p-3.5">Divisi</th>
                <th className="p-3.5">Tingkatan Akun (6 Level)</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-center">Aksi &amp; Hak Akses</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">
                    Tidak ada pengguna yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const currentLevel = user.level || (user.role === 'admin' ? 'super_admin' : 'staff');
                  const currentDiv = user.division || (user.role === 'penerimaan' ? 'Penerimaan' : user.role === 'keuangan' ? 'Keuangan' : 'Penyaluran');

                  return (
                    <tr key={user.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5">
                        <p className="font-black text-slate-900">{user.name}</p>
                        <p className="text-[11px] font-mono text-slate-400">{user.email}</p>
                      </td>

                      {/* Division Selector */}
                      <td className="p-3.5">
                        <select
                          value={currentDiv.toLowerCase()}
                          disabled={savingId === user.id}
                          onChange={(e) => handleUpdate(user.id, { division: e.target.value })}
                          className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500"
                        >
                          <option value="penerimaan">Penerimaan</option>
                          <option value="penyaluran">Penyaluran</option>
                          <option value="keuangan">Keuangan</option>
                          <option value="audit">Audit &amp; Pengawasan</option>
                        </select>
                      </td>

                      {/* 6-Level Selector */}
                      <td className="p-3.5">
                        <select
                          value={currentLevel}
                          disabled={savingId === user.id}
                          onChange={(e) => handleUpdate(user.id, { level: e.target.value })}
                          className="h-9 w-full max-w-[220px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-800 outline-none focus:border-emerald-500"
                        >
                          {SIX_LEVELS.map((lvl) => (
                            <option key={lvl.id} value={lvl.id}>
                              {lvl.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="p-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            user.is_active
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {user.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>

                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditUser(user);
                              setEditForm({
                                name: user.name,
                                email: user.email,
                                password: '',
                                level: user.level || 'staff',
                                division: user.division || (user.role === 'penerimaan' ? 'Penerimaan' : user.role === 'keuangan' ? 'Keuangan' : 'Penyaluran'),
                                is_active: user.is_active !== undefined ? user.is_active : true,
                              });
                            }}
                            className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200 transition cursor-pointer"
                            title="Edit profil akun"
                          >
                            <Edit2 className="size-3" />
                            Ubah
                          </button>

                          {user.role !== 'admin' && user.email !== 'admin@baznas.go.id' && (
                            <button
                              type="button"
                              onClick={() => setDeleteUserTarget(user)}
                              className="inline-flex items-center gap-1 rounded-xl bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                              title="Hapus akun pengguna"
                            >
                              <Trash2 className="size-3 text-rose-600" />
                              Hapus
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedUser(user)}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
                            title="Rincian hak akses"
                          >
                            <Lock className="size-3" />
                            Izin
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Permissions Matrix Dialog */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Matriks Hak Akses Granular
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-0.5">{selectedUser.name}</h3>
                <p className="text-xs text-slate-500 font-mono">
                  {selectedUser.email} · Divisi: {selectedUser.division || 'Penyaluran'} · Level: {selectedUser.level || 'Staff'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold text-slate-700">
                Kewenangan Operasional Sesuai Tingkatan ({selectedUser.level || 'Staff'}):
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {CAPABILITIES.map((cap) => {
                  const Icon = cap.icon;
                  const isSuper = selectedUser.level === 'super_admin' || selectedUser.role === 'admin';
                  const isPimpinan = selectedUser.level === 'pimpinan';
                  const isManager = selectedUser.level === 'manager';
                  const isPic = selectedUser.level === 'pic';
                  const isAudit = selectedUser.level === 'audit';

                  let granted = isSuper;
                  if (cap.key === 'view') granted = true;
                  if (cap.key === 'create') granted = isSuper || isManager || isPic || selectedUser.level === 'staff';
                  if (cap.key === 'edit') granted = isSuper || isManager || isPic;
                  if (cap.key === 'verify') granted = isSuper || isManager || isPic || isAudit;
                  if (cap.key === 'approve') granted = isSuper || isManager || isPimpinan;
                  if (cap.key === 'delete') granted = isSuper;

                  return (
                    <div
                      key={cap.key}
                      className={`flex items-center justify-between p-3 rounded-2xl border transition ${
                        granted
                          ? 'border-emerald-200 bg-emerald-50/60 text-emerald-950'
                          : 'border-slate-200 bg-slate-50 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-bold">
                        <Icon className="size-4 text-emerald-700" />
                        <span>{cap.label}</span>
                      </div>
                      <span className={`text-[11px] font-black ${granted ? 'text-emerald-700' : 'text-slate-400'}`}>
                        {granted ? '✓ Diizinkan' : '✕ Terkunci'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-[11px] text-slate-600 leading-relaxed">
              <strong>Prinsip Keamanan Sistem:</strong> Super Admin memiliki akses menyeluruh, namun seluruh aktivitas perubahan data dan persetujuan tetap tercatat dalam Audit Log dan riwayat versi.
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create User Modal (Level 1-5) */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleCreateUser}
            className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-4"
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Super Admin · Manajemen Pengguna
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-0.5">Tambah Akun Amil Baru</h3>
                <p className="text-xs text-slate-500">
                  Daftarkan amil baru pada tingkatan akun Level 1 s.d. Level 5 di divisi terkait.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Lengkap Amil</label>
                <input
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  placeholder="Contoh: Muhammad Ihsan, S.Sos."
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Email / Username Login</label>
                <input
                  required
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  placeholder="Contoh: ihsan@baznas.go.id atau ihsan"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Kata Sandi Awal <span className="text-slate-400 font-normal">(Default: baznas123)</span>
                </label>
                <input
                  type="password"
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  placeholder="Kosongkan untuk memakai sandi default baznas123"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tingkatan Akun</label>
                  <select
                    value={createForm.level}
                    onChange={(e) => setCreateForm({ ...createForm, level: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 outline-none focus:border-emerald-500"
                  >
                    <option value="staff">Level 1: Staff Operasional</option>
                    <option value="pic">Level 2: PIC / Koordinator</option>
                    <option value="manager">Level 3: Manager / Kepala Bidang</option>
                    <option value="pelaksana">Level 4: Pelaksana (Surveyor)</option>
                    <option value="audit">Level 4: Audit (SPI - Read Only)</option>
                    <option value="pimpinan">Level 5: Pimpinan Eksekutif</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Divisi / Departemen</label>
                  <select
                    value={createForm.division}
                    onChange={(e) => setCreateForm({ ...createForm, division: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500"
                  >
                    <option value="Penyaluran">Divisi Penyaluran</option>
                    <option value="Penerimaan">Divisi Penerimaan</option>
                    <option value="Keuangan">Divisi Keuangan &amp; PKP</option>
                    <option value="Audit & Pengawasan">Satuan Pengawas Internal (SPI)</option>
                    <option value="Pimpinan BAZNAS Kota Tangerang">Pimpinan</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-3 border-t border-slate-100">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-xs cursor-pointer"
              >
                {loading ? 'Menyimpan...' : 'Simpan Akun Baru'}
              </button>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit User Modal */}
      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleEditUser}
            className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-4"
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Super Admin · Edit Profil Amil
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-0.5">Ubah Data Akun: {editUser.name}</h3>
                <p className="text-xs text-slate-500 font-mono">{editUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditUser(null)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Lengkap</label>
                <input
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Email / Username</label>
                <input
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Reset Kata Sandi Baru <span className="text-slate-400 font-normal">(Kosongkan jika tidak diubah)</span>
                </label>
                <input
                  type="password"
                  value={editForm.password}
                  onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                  placeholder="Masukkan kata sandi baru (min 4 karakter)"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tingkatan Akun</label>
                  <select
                    value={editForm.level}
                    onChange={(e) => setEditForm({ ...editForm, level: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 outline-none focus:border-emerald-500"
                  >
                    <option value="staff">Level 1: Staff Operasional</option>
                    <option value="pic">Level 2: PIC / Koordinator</option>
                    <option value="manager">Level 3: Manager / Kepala Bidang</option>
                    <option value="pelaksana">Level 4: Pelaksana (Surveyor)</option>
                    <option value="audit">Level 4: Audit (SPI - Read Only)</option>
                    <option value="pimpinan">Level 5: Pimpinan Eksekutif</option>
                    {editUser.level === 'super_admin' && <option value="super_admin">Level 6: Super Admin</option>}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Divisi / Departemen</label>
                  <select
                    value={editForm.division}
                    onChange={(e) => setEditForm({ ...editForm, division: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500"
                  >
                    <option value="Penyaluran">Divisi Penyaluran</option>
                    <option value="Penerimaan">Divisi Penerimaan</option>
                    <option value="Keuangan">Divisi Keuangan &amp; PKP</option>
                    <option value="Audit & Pengawasan">Satuan Pengawas Internal (SPI)</option>
                    <option value="Pimpinan BAZNAS Kota Tangerang">Pimpinan</option>
                  </select>
                </div>
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editForm.is_active}
                    onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                    className="size-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Akun Aktif (Dapat Login ke Sistem)</span>
                </label>
              </div>
            </div>

            <div className="flex gap-2 pt-3 border-t border-slate-100">
              <button
                type="submit"
                disabled={savingId === editUser.id}
                className="flex-1 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-xs cursor-pointer"
              >
                {savingId === editUser.id ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
              <button
                type="button"
                onClick={() => setEditUser(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete User Confirmation Modal */}
      {deleteUserTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-rose-200 space-y-4">
            <div className="flex items-center gap-3 text-rose-700">
              <div className="grid size-10 place-items-center rounded-2xl bg-rose-100 text-rose-700">
                <Trash2 className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Konfirmasi Hapus Akun</h3>
                <p className="text-xs text-rose-600 font-semibold">Tindakan ini tidak dapat dibatalkan</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Apakah Anda yakin ingin menghapus akun amil <strong>{deleteUserTarget.name}</strong> ({deleteUserTarget.email}) dari divisi <strong>{deleteUserTarget.division || 'Penyaluran'}</strong>?
            </p>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                disabled={savingId === deleteUserTarget.id}
                onClick={() => handleDeleteUser(deleteUserTarget)}
                className="flex-1 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-700 transition shadow-xs cursor-pointer"
              >
                {savingId === deleteUserTarget.id ? 'Menghapus...' : 'Ya, Hapus Akun'}
              </button>
              <button
                type="button"
                onClick={() => setDeleteUserTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
