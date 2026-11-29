'use client';

import { useEffect, useState } from 'react';
import { ApiError, api } from '@/lib/api/client';
import type { PublicCompletenessResult } from '@/lib/api/types';

const DOCUMENTS = [
  ['surat_rekomendasi_upz', 'Surat Rekomendasi UPZ Kecamatan atau Masjid'],
  ['surat_keterangan_kelurahan', 'Surat Keterangan Kelurahan'],
  ['surat_permohonan', 'Surat Permohonan'],
  ['foto_rumah_depan', 'Foto Rumah Bagian Depan'],
  ['foto_rumah_dalam', 'Foto Rumah Bagian Dalam'],
  ['foto_rumah_kamar_mandi', 'Foto Rumah Kamar Mandi'],
  ['dokumen_pendukung', 'Dokumen Pendukung'],
  ['rekening_penerima_file', 'Bukti Rekening Penerima'],
] as const;

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

function getMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.status === 404) return 'Pengajuan tidak ditemukan. Periksa kode registrasi atau NIK Anda.';
  return error instanceof Error ? error.message : fallback;
}

export function PublicApplicationUpdate() {
  const [query, setQuery] = useState('');
  const [registrationCode, setRegistrationCode] = useState('');
  const [status, setStatus] = useState<PublicCompletenessResult | null>(null);
  const [files, setFiles] = useState<Record<string, File>>({});
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const executeLookup = async (valueToLookup: string) => {
    const value = valueToLookup.trim();
    const isCode = /^BAZ\.KT-2-PK-\d{6}-\d{4}$/i.test(value) || /^MST-\d{6}-\d{4}$/i.test(value);
    const isNik = /^\d{16}$/.test(value);
    if (!isCode && !isNik) {
      setError('Masukkan kode registrasi BAZ.KT-2-PK-YYMMDD-XXXX atau nomor berkas MST atau NIK 16 digit.');
      setNotice(''); setStatus(null); setFiles({}); setRegistrationCode('');
      return;
    }
    setLoading(true); setError(''); setNotice(''); setStatus(null); setFiles({}); setRegistrationCode('');
    try {
      let code = isCode ? value.toUpperCase() : value;
      if (isNik) {
        const tracked = await api.trackPublicApplication(value);
        code = tracked.data?.mustahik.registration_code || tracked.data?.mustahik.kode_registrasi || tracked.data?.mustahik.file_no || '';
        if (!code) throw new Error('Kode registrasi untuk NIK tersebut belum tersedia. Hubungi layanan BAZNAS untuk bantuan.');
      }
      const response = await api.getPublicApplicationCompleteness(code);
      if (!response.data) throw new Error('Status kelengkapan belum dapat ditampilkan.');
      setRegistrationCode((response.data.registration_code || code).toUpperCase());
      setStatus(response.data);
    } catch (caught) {
      setError(getMessage(caught, 'Status pengajuan belum dapat diperiksa. Coba lagi.'));
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const initialCode = params.get('kode') || params.get('nik') || params.get('q');
      if (initialCode) {
        setQuery(initialCode);
        executeLookup(initialCode);
      }
    }
  }, []);

  const lookup = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading) return;
    executeLookup(query);
  };

  const upload = async (event: React.FormEvent) => {
    event.preventDefault();
    if (uploading || !status || !registrationCode) return;
    const selected = Object.entries(files).filter(([key]) => status.missing_documents.includes(key));
    if (!selected.length) { setError('Pilih sedikitnya satu dokumen yang masih kurang.'); return; }
    if (selected.length > 5) { setError('Maksimal lima dokumen dapat dikirim dalam satu kali unggah.'); return; }
    setUploading(true); setError(''); setNotice('');
    const payload = new FormData();
    selected.forEach(([key, file]) => payload.append(key, file));
    try {
      await api.uploadPublicApplicationUpdate(registrationCode, payload);
      setFiles({});
      try {
        const refreshed = await api.getPublicApplicationCompleteness(registrationCode);
        if (!refreshed.data) throw new Error('Respons status kosong.');
        setStatus(refreshed.data);
        setNotice('Dokumen berhasil dikirim. Status kelengkapan telah diperbarui.');
      } catch {
        setNotice('Dokumen berhasil dikirim, tetapi status terbaru belum dapat dimuat. Muat ulang status beberapa saat lagi.');
      }
    } catch (caught) {
      setError(getMessage(caught, 'Dokumen belum berhasil dikirim. Silakan coba lagi.'));
    } finally { setUploading(false); }
  };

  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
    <form onSubmit={lookup} className="border-b border-slate-200 bg-emerald-950 p-5 text-white sm:p-7">
      <label htmlFor="application-lookup" className="block text-sm font-bold">Kode registrasi atau NIK</label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <input id="application-lookup" value={query} onChange={(e) => setQuery(e.target.value)} disabled={loading || uploading} placeholder="BAZ.KT-2-PK-261011-0001 atau NIK 16 digit" className="min-h-12 min-w-0 flex-1 rounded-xl border border-white/30 bg-white px-4 text-sm font-medium text-slate-950 outline-none focus:ring-4 focus:ring-amber-300/60" />
        <button type="submit" disabled={loading || uploading} className="min-h-12 rounded-xl bg-amber-400 px-6 text-sm font-black text-emerald-950 disabled:cursor-wait disabled:opacity-60">{loading ? 'Memeriksa…' : 'Periksa berkas'}</button>
      </div>
      <p className="mt-2 text-xs leading-5 text-emerald-100">Untuk pencarian dengan NIK, sistem akan mencari kode registrasi terlebih dahulu.</p>
    </form>
    <div className="space-y-5 p-5 sm:p-7">
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">{notice}</p>}
      {status && <>
        <section aria-label="Ringkasan permohonan" className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Ringkasan permohonan</p><p className="mt-1 font-mono text-sm font-black text-emerald-800">{status.registration_code || status.file_no}</p></div><span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-900">{status.status || 'Status tersedia'}</span></div>
          <dl className="mt-4 grid gap-3 border-t border-slate-200 pt-4 text-sm sm:grid-cols-2"><div><dt className="text-xs font-semibold text-slate-500">Program</dt><dd className="mt-1 font-bold text-slate-900">{status.program || 'Belum tersedia'}</dd></div><div><dt className="text-xs font-semibold text-slate-500">Kebutuhan</dt><dd className="mt-1 font-bold text-slate-900">{status.request_title || 'Belum tersedia'}</dd></div></dl>
          <p className="mt-4 text-sm font-bold text-slate-800">{status.complete ? 'Berkas persyaratan lengkap.' : `${status.missing_documents.length} berkas perlu dilengkapi.`}</p>
        </section>
        <section aria-label="Checklist dokumen"><h2 className="text-lg font-black text-slate-950">Checklist dokumen</h2><ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200">{DOCUMENTS.map(([key, label]) => { const missing = status.missing_documents.includes(key); return <li key={key} className="flex items-start gap-3 px-4 py-3"><span aria-hidden="true" className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-xs font-black ${missing ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{missing ? '!' : '✓'}</span><div><p className="text-sm font-semibold text-slate-900">{label}</p><p className={`mt-0.5 text-xs font-bold ${missing ? 'text-amber-800' : 'text-emerald-800'}`}>{missing ? 'Perlu dilengkapi' : 'Tersedia'}</p></div></li>; })}</ul></section>
        {status.missing_documents.length > 0 && <form onSubmit={upload} className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 sm:p-5"><h2 className="text-lg font-black text-slate-950">Unggah dokumen susulan</h2><p className="mt-1 text-sm leading-5 text-slate-600">Pilih dokumen yang kurang. Maksimal lima file per kiriman; format PDF, JPG, atau PNG, maksimal 5 MB per file.</p><div className="mt-4 grid gap-4 sm:grid-cols-2">{DOCUMENTS.filter(([key]) => status.missing_documents.includes(key)).map(([key, label]) => <label key={key} className="block text-xs font-bold text-slate-700">{label}<input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(e) => { const file = e.target.files?.[0]; if (!file) return; if (!ACCEPTED_TYPES.includes(file.type) || file.size > MAX_FILE_SIZE) { setError('File harus PDF, JPG, atau PNG dan berukuran maksimal 5 MB.'); e.currentTarget.value = ''; return; } setError(''); setFiles((current) => ({ ...current, [key]: file })); }} className="mt-2 block w-full rounded-lg border border-slate-300 bg-white p-2 text-xs" /></label>)}</div><button type="submit" disabled={uploading || loading} className="mt-5 min-h-11 rounded-xl bg-emerald-800 px-5 text-sm font-black text-white disabled:opacity-60">{uploading ? 'Mengunggah…' : 'Kirim dokumen susulan'}</button></form>}
      </>}
    </div>
  </section>;
}
