'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError, apiFetch } from '@/lib/api/client';
import { useAuth } from '@/components/auth/AuthProvider';
import { normalizeAccessActor } from '@/components/auth/access';
import {
  ArrowRight,
  CircleAlert,
  CircleCheck,
  Link2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';

type Rkat = { id: string; code: string; name: string; fiscal_year: number; budget_amount: number | string; division: string; is_active: boolean };
type Coa = { id: string; code: string; name: string; category: string; division?: string; normal_balance: 'debit' | 'credit'; is_active: boolean };
type Mapping = { id: string; rkat_id: string; coa_id: string; rkat_code?: string; rkat_name?: string; coa_code?: string; coa_name?: string; allocation_percentage: number | string; notes?: string; is_active: boolean };
type Tab = 'rkat' | 'coa' | 'mapping';
const inputClass = 'mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100';

function permitted(user: ReturnType<typeof useAuth>['user']) {
  const actor = normalizeAccessActor(user);
  return actor.isAdmin || actor.level === 'pimpinan' || actor.level === 'super_admin' || Boolean(user?.capabilities?.includes('*:system:manage') || user?.capabilities?.includes('keuangan:system:manage'));
}

async function data<T>(path: string, init?: RequestInit): Promise<T[]> {
  const result = await apiFetch<T[]>(path, init);
  if (result.success !== true || !Array.isArray(result.data)) throw new Error(result.message || 'Respons server tidak sesuai kontrak.');
  return result.data;
}

export function RkatCoaWorkspace() {
  const { user } = useAuth();
  const allowed = permitted(user);
  const [tab, setTab] = useState<Tab>('rkat');
  const [rkat, setRkat] = useState<Rkat[]>([]);
  const [coa, setCoa] = useState<Coa[]>([]);
  const [mappings, setMappings] = useState<Mapping[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [year, setYear] = useState(2027);
  const [active, setActive] = useState('all');
  const [editing, setEditing] = useState<Rkat | Coa | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [selectedRkatForMap, setSelectedRkatForMap] = useState<string>('');

  const load = useCallback(async () => {
    if (!allowed) return;
    setLoading(true); setError('');
    try {
      const [rkatRows, coaRows, mappingRows] = await Promise.all([
        data<Rkat>(`/api/rkat/accounts?fiscal_year=${year}`),
        data<Coa>('/api/coa/accounts'),
        data<Mapping>('/api/rkat-coa-mappings'),
      ]);
      setRkat(rkatRows); setCoa(coaRows); setMappings(mappingRows);
    } catch (cause) {
      setError(cause instanceof ApiError && cause.status === 403 ? 'Akses ditolak oleh server. Data terlindungi.' : cause instanceof ApiError && cause.status === 401 ? 'Sesi berakhir. Silakan masuk kembali.' : cause instanceof Error ? cause.message : 'Data RKAT & COA gagal dimuat.');
      setRkat([]); setCoa([]); setMappings([]);
    } finally { setLoading(false); }
  }, [allowed, year]);
  useEffect(() => { void load(); }, [load]);

  const visibleRkat = useMemo(() => rkat.filter((row) => (active === 'all' || row.is_active === (active === 'active')) && `${row.code} ${row.name} ${row.division}`.toLowerCase().includes(search.toLowerCase())), [rkat, active, search]);
  const visibleCoa = useMemo(() => coa.filter((row) => (active === 'all' || row.is_active === (active === 'active')) && `${row.code} ${row.name} ${row.category}`.toLowerCase().includes(search.toLowerCase())), [coa, active, search]);
  const visibleMappings = useMemo(() => mappings.filter((row) => (active === 'all' || row.is_active === (active === 'active')) && `${row.rkat_code || ''} ${row.rkat_name || ''} ${row.coa_code || ''} ${row.coa_name || ''} ${row.notes || ''}`.toLowerCase().includes(search.toLowerCase())), [mappings, active, search]);
  const linked = new Set(mappings.filter((row) => row.is_active).map((row) => row.rkat_id));

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget); const isRkat = tab === 'rkat';
    const payload = isRkat ? { code: String(form.get('code')).trim(), name: String(form.get('name')).trim(), fiscal_year: Number(form.get('fiscal_year')), budget_amount: Number(form.get('budget_amount')), division: String(form.get('division')).trim(), is_active: form.get('is_active') === 'on' } : { code: String(form.get('code')).trim(), name: String(form.get('name')).trim(), category: String(form.get('category')), normal_balance: String(form.get('normal_balance')), division: 'PKP', is_active: form.get('is_active') === 'on' };
    if (!payload.code || !payload.name || (isRkat && (!Number.isFinite((payload as { budget_amount: number }).budget_amount) || (payload as { budget_amount: number }).budget_amount < 0))) { setError('Lengkapi kode, nama, dan pagu anggaran yang valid.'); return; }
    try { const id = editing?.id; const path = isRkat ? '/api/rkat/accounts' : '/api/coa/accounts'; await apiFetch(id ? `${path}/${id}` : path, { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) }); setEditing(null); setFormOpen(false); setNotice('Perubahan berhasil disimpan.'); await load(); }
    catch (cause) { setError(cause instanceof ApiError && cause.status === 403 ? 'Server menolak perubahan (403). Tidak ada data yang diubah.' : cause instanceof Error ? cause.message : 'Perubahan gagal disimpan.'); }
  }

  async function createMapping(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget); const percent = Number(form.get('allocation_percentage'));
    if (!Number.isFinite(percent) || percent <= 0 || percent > 100) { setError('Persentase alokasi harus lebih dari 0 sampai 100.'); return; }
    try { await apiFetch('/api/rkat-coa-mappings', { method: 'POST', body: JSON.stringify({ rkat_id: form.get('rkat_id'), coa_id: form.get('coa_id'), allocation_percentage: percent, notes: String(form.get('notes') || '').trim(), is_active: true }) }); setMapOpen(false); setNotice('Mapping berhasil dibuat.'); await load(); }
    catch (cause) { setError(cause instanceof ApiError && cause.status === 403 ? 'Server menolak perubahan (403).' : cause instanceof Error ? cause.message : 'Mapping gagal dibuat.'); }
  }

  async function removeMapping(row: Mapping) {
    if (!window.confirm('Hapus mapping RKAT ke COA ini?')) return;
    try { await apiFetch(`/api/rkat-coa-mappings/${row.id}`, { method: 'DELETE' }); setNotice('Mapping berhasil dihapus.'); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Mapping gagal dihapus.'); }
  }
  async function toggleRkat(row: Rkat) {
    if (!window.confirm(`${row.is_active ? 'Nonaktifkan' : 'Aktifkan'} akun ${row.name}?`)) return;
    try { await apiFetch(`/api/rkat/accounts/${row.id}`, { method: 'PUT', body: JSON.stringify({ ...row, is_active: !row.is_active }) }); setNotice('Status akun diperbarui.'); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Status gagal diperbarui.'); }
  }

  if (!allowed) return <section aria-label="RKAT dan COA" className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><h2 className="font-bold text-amber-950">Akses RKAT & COA tidak tersedia</h2><p className="mt-1 text-sm text-amber-900">Bagian ini hanya tersedia bagi Super Admin, Pimpinan, atau akun dengan capability pengelolaan sistem.</p></section>;
  return <section aria-label="RKAT dan COA" className="space-y-5 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 font-sans">
    {/* Roadmap & Concept Explanation Banner */}
    <div className="rounded-2xl border border-purple-200 bg-gradient-to-r from-purple-50/90 via-indigo-50/70 to-emerald-50/80 p-4 sm:p-5 shadow-2xs">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-purple-700 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
              Struktur Relasi Pembukuan
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-900">
              <Sparkles className="size-3 text-purple-600" />
              Roadmap Integrasi AI BAZNAS
            </span>
          </div>
          <h3 className="text-xs font-black text-slate-900">
            Konsep Integrasi: Akun Program RKAT Divisi ➜ Chart of Accounts (COA) Divisi PKP (Akuntansi)
          </h3>
          <p className="text-[11px] text-slate-600 leading-relaxed max-w-4xl">
            Setiap akun program RKAT (Rencana Kerja &amp; Anggaran Tahunan) dihubungkan ke akun COA divisi PKP dengan persentase alokasi yang ditentukan. 
            Saat ini penambahan dan pengeditan manual disediakan secara terstruktur agar verifikasi akurasi buku kas dan realisasi pagu terlihat jelas. 
            Ke depannya, sistem akan mendukung <strong>upload file workbook/dokumen</strong> secara langsung dengan analisis dan pemetaan relasi otomatis oleh AI.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <label className="inline-flex items-center gap-1.5 rounded-xl border border-purple-300 bg-purple-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-purple-800 transition cursor-pointer shadow-xs">
            <Sparkles className="size-3.5 text-purple-200" />
            <span>Upload File Mapping / Workbook</span>
            <input
              type="file"
              accept=".json,.xlsx,.csv"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  const text = await file.text();
                  const parsed = JSON.parse(text);
                  const res = await apiFetch<any>('/api/rkat-coa/batch-import', {
                    method: 'POST',
                    body: JSON.stringify(parsed),
                  });
                  setNotice(res.message || 'File berhasil diimpor ke sistem.');
                  await load();
                } catch (err: any) {
                  setError('Gagal membaca file atau format belum didukung: ' + (err?.message || 'Pastikan file JSON valid'));
                }
              }}
            />
          </label>
          <span className="rounded-xl border border-purple-200 bg-white/90 px-3 py-1.5 text-center text-xs font-bold text-purple-950 shadow-2xs">
            {mappings.filter((m) => m.is_active).length} Relasi Terpasang
          </span>
        </div>
      </div>
    </div>

    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4"><div><p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Administrasi Anggaran</p><h2 className="mt-1 text-xl font-black text-slate-950">RKAT & COA PKP</h2><p className="mt-1 text-sm text-slate-600">Kelola akun dan alokasi keterkaitan dengan COA.</p></div><button onClick={() => void load()} className="inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 text-sm font-bold"><RefreshCw className="size-4"/>Muat ulang</button></header>
    <div role="tablist" aria-label="Data RKAT dan COA" className="flex gap-2 overflow-x-auto border-b">{(['rkat','coa','mapping'] as const).map((item) => <button key={item} role="tab" aria-selected={tab === item} onClick={() => { setTab(item); setSearch(''); setError(''); setEditing(null); setFormOpen(false); }} className={`min-h-11 shrink-0 border-b-2 px-3 text-sm font-bold ${tab === item ? 'border-emerald-700 text-emerald-800' : 'border-transparent text-slate-500'}`}>{item === 'rkat' ? 'Akun RKAT' : item === 'coa' ? 'Master COA' : 'Mapping'}</button>)}</div>
    <div className="flex flex-col gap-2 sm:flex-row">{tab === 'rkat' && (
      <div className="flex items-center gap-1.5">
        <label className="text-xs font-bold text-slate-600 flex items-center">
          Tahun anggaran
          <input
            aria-label="Tahun anggaran"
            type="number"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="ml-2 h-10 w-24 rounded-lg border px-2 text-xs font-bold"
          />
        </label>
        <button
          type="button"
          onClick={() => setYear(2027)}
          className={`rounded-lg px-2.5 py-2 text-xs font-bold transition cursor-pointer ${
            year === 2027 ? 'bg-purple-700 text-white shadow-2xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          2027 (Terbaru)
        </button>
        <button
          type="button"
          onClick={() => setYear(2026)}
          className={`rounded-lg px-2.5 py-2 text-xs font-bold transition cursor-pointer ${
            year === 2026 ? 'bg-emerald-700 text-white shadow-2xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          2026
        </button>
      </div>
    )}<label className="relative min-w-48 flex-1"><Search className="absolute left-3 top-3 size-4 text-slate-400"/><input aria-label="Cari akun" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari kode atau nama akun" className="h-10 w-full rounded-lg border pl-9 pr-3 text-sm"/></label><select aria-label="Filter status" value={active} onChange={(e) => setActive(e.target.value)} className="h-10 rounded-lg border px-3 text-sm"><option value="all">Semua status</option><option value="active">Aktif</option><option value="inactive">Nonaktif</option></select>
      {tab !== 'mapping' && <button onClick={() => { setEditing(null); setFormOpen(true); }} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-bold text-white"><Plus className="size-4"/>Tambah akun</button>}
      {tab === 'mapping' && <button onClick={() => setMapOpen(true)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-bold text-white"><Plus className="size-4"/>Tambah mapping</button>}</div>
    {notice && <p role="status" className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"><CircleCheck className="size-4"/>{notice}<button className="ml-auto" onClick={() => setNotice('')}>Tutup</button></p>}{error && <p role="alert" className="flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-900"><CircleAlert className="size-4"/>{error}<button className="ml-auto" onClick={() => setError('')}>Tutup</button></p>}
    {tab === 'mapping' && <p className="text-xs leading-5 text-slate-600">Status mapping mengikuti data server. Kontrak API saat ini tidak menyediakan aksi ubah status; mapping baru aktif dan dapat dihapus.</p>}
    {loading ? <p role="status" className="p-10 text-center text-sm text-slate-500">Memuat data…</p> : tab === 'rkat' ? <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead><tr className="border-b text-xs uppercase text-slate-500">{['Kode','Nama akun','Divisi','Pagu anggaran','Status','Relasi','Aksi'].map((x) => <th className="p-3" key={x}>{x}</th>)}</tr></thead><tbody>{visibleRkat.map((row) => {
  const rowMappings = mappings.filter((m) => m.rkat_id === row.id && m.is_active);
  const isLinked = rowMappings.length > 0;
  return (
    <tr key={row.id} className="border-b hover:bg-slate-50 transition">
      <td className="p-3 font-mono font-bold text-slate-900">{row.code}</td>
      <td className="p-3 font-bold text-slate-900">{row.name}</td>
      <td className="p-3">
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
          {row.division}
        </span>
      </td>
      <td className="p-3 font-semibold text-emerald-950">
        Rp {Number(row.budget_amount).toLocaleString('id-ID')}
      </td>
      <td className="p-3">
        <button
          onClick={() => void toggleRkat(row)}
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
            row.is_active
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-slate-100 text-slate-500'
          }`}
        >
          {row.is_active ? 'Aktif' : 'Nonaktif'}
        </button>
      </td>
      <td className="p-3">
        <div className="flex flex-col gap-1 items-start">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {isLinked ? 'Terhubung' : 'Belum terhubung'}
          </span>
          {isLinked ? (
            <div className="flex flex-wrap items-center gap-1">
              {rowMappings.map((m) => (
                <span
                  key={m.id}
                  className="inline-flex items-center gap-1 rounded-md bg-purple-50 border border-purple-200 px-2 py-0.5 text-[10px] font-bold text-purple-900"
                  title={`COA: ${m.coa_name} (${m.allocation_percentage}%)`}
                >
                  <Link2 className="size-2.5 text-purple-600" />
                  {m.coa_code} ({m.allocation_percentage}%)
                </span>
              ))}
              <button
                type="button"
                onClick={() => {
                  setSelectedRkatForMap(row.id);
                  setMapOpen(true);
                }}
                className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 hover:text-emerald-900 hover:underline cursor-pointer"
              >
                + Relasi
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSelectedRkatForMap(row.id);
                setMapOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-dashed border-emerald-400 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 transition shadow-2xs cursor-pointer"
            >
              <Plus className="size-3" />
              Hubungkan COA
            </button>
          )}
        </div>
      </td>
      <td className="p-3">
        <button
          onClick={() => {
            setEditing(row);
            setFormOpen(false);
          }}
          className="font-bold text-emerald-800 hover:underline cursor-pointer"
        >
          Ubah
        </button>
      </td>
    </tr>
  );
})}</tbody></table>{!visibleRkat.length && <p className="p-8 text-center text-sm text-slate-500">Belum ada akun RKAT pada filter ini.</p>}</div> : tab === 'coa' ? <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead><tr className="border-b text-xs uppercase text-slate-500">{['Kode','Nama akun','Kategori','Saldo normal','Status','Aksi'].map((x) => <th className="p-3" key={x}>{x}</th>)}</tr></thead><tbody>{visibleCoa.map((row) => <tr key={row.id} className="border-b"><td className="p-3 font-mono">{row.code}</td><td className="p-3 font-bold">{row.name}</td><td className="p-3">{row.category}</td><td className="p-3 capitalize">{row.normal_balance}</td><td className="p-3">{row.is_active ? 'Aktif' : 'Nonaktif'}</td><td className="p-3"><button onClick={() => { setEditing(row); setFormOpen(false); }} className="font-bold text-emerald-800">Ubah</button></td></tr>)}</tbody></table>{!visibleCoa.length && <p className="p-8 text-center text-sm text-slate-500">Belum ada akun COA pada filter ini.</p>}</div> : <div className="space-y-4">
      {visibleMappings.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleMappings.map((row) => (
            <div key={row.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
                <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-900">
                  RKAT: {row.rkat_code}
                </span>
                <span className="rounded-md bg-purple-100 px-2 py-0.5 text-[11px] font-black text-purple-900">
                  COA PKP: {row.coa_code}
                </span>
              </div>
              <div className="py-3 space-y-1.5">
                <p className="text-xs font-black text-slate-900 truncate">{row.rkat_name}</p>
                <div className="flex items-center gap-1.5 text-slate-400">
                  <ArrowRight className="size-3.5 text-emerald-600 shrink-0" />
                  <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                    Alokasi {row.allocation_percentage}%
                  </span>
                  <ArrowRight className="size-3.5 text-purple-600 shrink-0" />
                </div>
                <p className="text-xs font-semibold text-slate-700 truncate">{row.coa_name}</p>
                {row.notes && <p className="text-[11px] text-slate-500 italic truncate">Catatan: {row.notes}</p>}
              </div>
              <div className="flex items-center justify-between border-t border-slate-200/80 pt-2 text-[11px]">
                <span className="font-bold text-slate-500">Divisi PKP</span>
                <button
                  onClick={() => void removeMapping(row)}
                  className="inline-flex items-center gap-1 font-bold text-rose-600 hover:text-rose-800 hover:underline cursor-pointer"
                >
                  <Trash2 className="size-3" />
                  Hapus Relasi
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead><tr className="border-b text-xs uppercase text-slate-500">{['Akun RKAT','Akun COA PKP','Alokasi','Catatan','Status','Aksi'].map((x) => <th className="p-3" key={x}>{x}</th>)}</tr></thead><tbody>{visibleMappings.map((row) => <tr key={row.id} className="border-b"><td className="p-3">{row.rkat_code} · {row.rkat_name}</td><td className="p-3">{row.coa_code} · {row.coa_name}</td><td className="p-3">{row.allocation_percentage}%</td><td className="p-3">{row.notes || '—'}</td><td className="p-3">{row.is_active ? 'Aktif' : 'Nonaktif'}</td><td className="p-3"><button onClick={() => void removeMapping(row)} className="font-bold text-rose-700">Hapus</button></td></tr>)}</tbody></table>{!visibleMappings.length && <p className="p-8 text-center text-sm text-slate-500">Tidak ada mapping yang cocok dengan filter.</p>}</div>
    </div>}
    {(formOpen || editing !== null) && <form onSubmit={save} className="rounded-xl border bg-slate-50 p-4"><h3 className="font-bold">{editing ? 'Ubah akun' : 'Akun baru'}</h3><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-sm">Kode akun<input name="code" required defaultValue={editing?.code || ''} className={inputClass}/></label><label className="text-sm">Nama akun<input name="name" required defaultValue={editing?.name || ''} className={inputClass}/></label>{tab === 'rkat' ? <><label className="text-sm">Tahun anggaran<input name="fiscal_year" required type="number" defaultValue={(editing as Rkat | null)?.fiscal_year || year} className={inputClass}/></label><label className="text-sm">Pagu anggaran (Rp)<input name="budget_amount" required type="number" min="0" defaultValue={(editing as Rkat | null)?.budget_amount || ''} className={inputClass}/></label><label className="text-sm">Divisi<input name="division" required defaultValue={(editing as Rkat | null)?.division || 'PKP'} className={inputClass}/></label></> : <><label className="text-sm">Kategori<input name="category" required defaultValue={(editing as Coa | null)?.category || ''} className={inputClass}/></label><label className="text-sm">Saldo normal<select name="normal_balance" defaultValue={(editing as Coa | null)?.normal_balance || 'debit'} className={inputClass}><option value="debit">Debit</option><option value="credit">Kredit</option></select></label></>}<label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked={editing ? editing.is_active : true}/>Aktif</label></div><div className="mt-4 flex gap-2"><button className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white">Simpan</button><button type="button" onClick={() => { setEditing(null); setFormOpen(false); }} className="rounded-lg border px-4 py-2 text-sm font-bold">Batal</button></div></form>}
    {mapOpen && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/50 p-4 backdrop-blur-2xs"><form onSubmit={createMapping} className="w-full max-w-lg space-y-3 rounded-2xl bg-white p-5"><h3 className="text-lg font-black">Mapping RKAT ke COA PKP</h3><label className="block text-sm">Akun RKAT<select required name="rkat_id" defaultValue={selectedRkatForMap} className={inputClass}><option value="">Pilih akun</option>{rkat.filter((x) => x.is_active).map((x) => <option key={x.id} value={x.id}>{x.code} · {x.name}</option>)}</select></label><label className="block text-sm">Akun COA<select required name="coa_id" className={inputClass}><option value="">Pilih COA</option>{coa.filter((x) => x.is_active).map((x) => <option key={x.id} value={x.id}>{x.code} · {x.name}</option>)}</select></label><label className="block text-sm">Persentase alokasi<input required name="allocation_percentage" type="number" min="0.01" max="100" step="0.01" defaultValue="100" className={inputClass}/></label><label className="block text-sm">Catatan<textarea name="notes" rows={3} placeholder="Catatan alokasi atau dasar hukum pemetaan..." className={inputClass}/></label><div className="flex gap-2"><button className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white">Simpan mapping</button><button type="button" onClick={() => setMapOpen(false)} className="rounded-lg border px-4 py-2 text-sm font-bold">Batal</button></div></form></div>}
  </section>;
}
