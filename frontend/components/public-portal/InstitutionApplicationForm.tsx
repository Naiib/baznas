'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ApiError, api } from '@/lib/api/client';
import { formatRupiah, parseRupiah, terbilang } from '@/lib/public-portal/currency';
import { formatIntakeError } from '@/lib/public-portal/errors';

const DOCS = [
  ['ktp', 'KTP PIC'], ['surat_permohonan', 'Surat permohonan resmi lembaga'],
  ['proposal', 'Akta/SK Kemenkumham atau keterangan terdaftar'], ['rekomendasi_upz', 'Surat rekomendasi'],
  ['rekening_lembaga', 'Bukti rekening bank lembaga'],
] as const;

const SUPPORTING_DOCS = [
  ['dokumen_pendukung', 'Dokumen Pendukung 1 (Opsional)'],
  ['dokumen_pendukung_2', 'Dokumen Pendukung 2 (Opsional)'],
  ['dokumen_pendukung_3', 'Dokumen Pendukung 3 (Opsional)'],
] as const;

export function InstitutionApplicationForm() {
  const [form, setForm] = useState({ name: '', kind: '', address: '', kecamatan: '', kelurahan: '', phone: '', pic: '', role: '', nik: '', picPhone: '', program: '', title: '', amount: '', purpose: '' });
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [error, setError] = useState('');
  const [number, setNumber] = useState('');
  const [busy, setBusy] = useState(false);
  const change = (key: keyof typeof form, value: string) => setForm((old) => ({ ...old, [key]: value }));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.pic.trim() || !form.picPhone.trim() || !form.address.trim() || !form.title.trim() || !form.program) return setError('Lengkapi identitas lembaga, PIC, alamat, program, dan kebutuhan.');
    if (form.nik && !/^\d{16}$/.test(form.nik)) return setError('NIK PIC harus terdiri dari 16 digit angka.');
    const missing = DOCS.filter(([key]) => !files[key]).map(([, label]) => label);
    if (missing.length) return setError(`Unggah seluruh dokumen wajib: ${missing.join(', ')}.`);
    setBusy(true); setError('');
    const body = new FormData();
    body.set('applicant_status', 'Lembaga'); body.set('applicant_type', 'Lembaga'); body.set('name', form.name);
    body.set('pic_name', form.pic); body.set('pic_phone', form.picPhone); if (form.nik) body.set('nik', form.nik);
    body.set('address', form.address); body.set('kecamatan', form.kecamatan); body.set('kelurahan', form.kelurahan);
    body.set('request_title', form.title); body.set('program', form.program); body.set('proposed_amount', form.amount || '0'); body.set('notes', form.purpose);
    DOCS.forEach(([key]) => { if (files[key]) body.set(key, files[key]!); });
    SUPPORTING_DOCS.forEach(([key]) => { if (files[key]) body.set(key, files[key]!); });
    try { const response = await api.submitPublicApplication(body); const code = response.data?.registration_code || response.data?.file_no; if (!code) throw new Error('Nomor registrasi tidak diterima dari server.'); setNumber(code); }
    catch (caught) { const fields = caught instanceof ApiError ? caught.field_errors : undefined; setError(caught instanceof ApiError ? formatIntakeError(caught.message, fields) : caught instanceof Error ? caught.message : 'Pengajuan belum terkirim.'); }
    finally { setBusy(false); }
  };
  if (number) return (
    <section className="mx-auto max-w-3xl rounded-2xl bg-white p-8 text-center shadow-xl">
      <h1 className="text-2xl font-black text-emerald-900">Permohonan terkirim</h1>
      <p className="mt-3">Nomor registrasi dari server: <strong className="font-mono text-lg text-emerald-800">{number}</strong></p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href={`/cek-pengajuan?kode=${encodeURIComponent(number)}`}
          className="rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-xs"
        >
          Cek status pengajuan
        </Link>
        <Link
          className="rounded-xl border border-slate-300 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
          href="/"
        >
          Kembali ke beranda
        </Link>
      </div>
    </section>
  );
  const input = (label: string, key: keyof typeof form, required = false, type = 'text', hint?: string) => (
    <label className="block text-xs font-bold text-slate-700">
      {label}{required && <span className="text-rose-600"> *</span>}
      <input
        type={type}
        maxLength={key === 'nik' ? 16 : undefined}
        value={form[key]}
        placeholder={key === 'picPhone' ? '62081234567890' : undefined}
        onChange={(e) => {
          const val = key === 'nik' ? e.target.value.replace(/\D/g, '').slice(0, 16) : e.target.value;
          change(key, val);
        }}
        className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
      />
      {hint && <span className="mt-1 block text-[11px] font-normal text-slate-500">{hint}</span>}
    </label>
  );
  return <form onSubmit={submit} className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white shadow-xl">
    <header className="rounded-t-2xl bg-emerald-950 px-6 py-6 text-white"><p className="text-xs font-bold uppercase tracking-widest text-emerald-200">BAZNAS Kota Tangerang</p><h1 className="mt-2 text-2xl font-black">Permohonan Bantuan Lembaga</h1><p className="mt-1 text-sm text-emerald-100">Lengkapi data lembaga, penanggung jawab, kebutuhan, dan dokumen.</p></header>
    <div className="grid gap-5 p-6 sm:grid-cols-2">
      <h2 className="sm:col-span-2 font-black text-slate-900">Identitas lembaga</h2>{input('Nama lembaga', 'name', true)}{input('Jenis lembaga', 'kind', true)}{input('Alamat', 'address', true)}{input('Kecamatan', 'kecamatan', true)}{input('Kelurahan', 'kelurahan', true)}{input('Telepon kantor', 'phone')}
      <h2 className="sm:col-span-2 font-black text-slate-900">Penanggung jawab (PIC)</h2>{input('Nama PIC', 'pic', true)}{input('Jabatan', 'role', true)}{input('NIK PIC (16 digit)', 'nik', false, 'text', 'Maksimal 16 digit angka sesuai KTP')}{input('No. HP/WhatsApp PIC', 'picPhone', true, 'text', 'Gunakan kode negara dan nomor telepon, contoh: 62081234567890')}
      <h2 className="sm:col-span-2 font-black text-slate-900">Kebutuhan bantuan</h2>{input('Program pilar BAZNAS', 'program', true)}{input('Judul permohonan/kegiatan', 'title', true)}<label className="block text-xs font-bold text-slate-700">Usulan anggaran<input value={formatRupiah(form.amount)} onChange={(e) => change('amount', parseRupiah(e.target.value))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 px-3 text-sm" />{form.amount && <span className="mt-1 block font-normal">{terbilang(Number(form.amount))}</span>}</label><label className="sm:col-span-2 block text-xs font-bold text-slate-700">Deskripsi kebutuhan / proposal<textarea value={form.purpose} onChange={(e) => change('purpose', e.target.value)} rows={4} className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-sm" /></label>
      <h2 className="sm:col-span-2 font-black text-slate-900">Berkas wajib</h2>
      {DOCS.map(([key, label]) => {
        const isUploaded = Boolean(files[key]);
        return (
          <label
            key={key}
            className={`block rounded-xl border-2 p-4 text-xs font-bold transition cursor-pointer ${
              isUploaded
                ? 'border-emerald-500 bg-emerald-50/70 border-solid'
                : 'border-dashed border-slate-300 bg-slate-50/60 hover:bg-slate-100/60'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-900">{label} <span className="text-rose-600">*</span></span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                isUploaded ? 'bg-emerald-700 text-white' : 'bg-slate-200 text-slate-600'
              }`}>
                {isUploaded ? '✓ Sudah Diunggah' : 'Belum Diunggah'}
              </span>
            </div>
            <input
              aria-label={label}
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              onChange={(e) => setFiles((old) => ({ ...old, [key]: e.target.files?.[0] || null }))}
              className="mt-2 block w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[11px] file:font-bold file:bg-emerald-100 file:text-emerald-800"
            />
            {isUploaded && files[key] && (
              <span className="mt-1.5 block text-[11px] font-normal text-emerald-800 truncate">
                File: <strong>{files[key]!.name}</strong> ({(files[key]!.size / 1024).toFixed(0)} KB)
              </span>
            )}
          </label>
        );
      })}
      {SUPPORTING_DOCS.map(([key, label]) => {
        const isUploaded = Boolean(files[key]);
        return (
          <label
            key={key}
            className={`block rounded-2xl border p-4 text-xs font-bold transition ${
              isUploaded
                ? 'border-emerald-500 bg-emerald-50/70 border-solid'
                : 'border-dashed border-slate-300 bg-slate-50/60 hover:bg-slate-100/60'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-900">{label}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                isUploaded ? 'bg-emerald-700 text-white' : 'bg-slate-200 text-slate-600'
              }`}>
                {isUploaded ? '✓ Terunggah' : 'Pilihan'}
              </span>
            </div>
            <input
              aria-label={label}
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              onChange={(e) => setFiles((old) => ({ ...old, [key]: e.target.files?.[0] || null }))}
              className="mt-2 block w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[11px] file:font-bold file:bg-emerald-100 file:text-emerald-800"
            />
            {isUploaded && files[key] && (
              <span className="mt-1.5 block text-[11px] font-normal text-emerald-800 truncate">
                File: <strong>{files[key]!.name}</strong> ({(files[key]!.size / 1024).toFixed(0)} KB)
              </span>
            )}
          </label>
        );
      })}
      {error && <p role="alert" className="sm:col-span-2 rounded-xl bg-rose-50 p-4 text-sm font-bold text-rose-800">{error}</p>}
      <button disabled={busy} className="sm:col-span-2 rounded-xl bg-emerald-800 px-5 py-3 font-bold text-white disabled:opacity-60">{busy ? 'Mengirim…' : 'Kirim permohonan'}</button>
    </div></form>;
}
