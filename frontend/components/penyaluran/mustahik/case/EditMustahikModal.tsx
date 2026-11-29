'use client';

import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Save,
  ArrowRight,
  ShieldAlert
} from 'lucide-react';
import { api } from '@/lib/api/client';
import type { Mustahik } from '@/lib/api/types';

interface EditMustahikModalProps {
  mustahik: Mustahik | null;
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function EditMustahikModal({
  mustahik,
  isOpen,
  onClose,
  onSaved,
}: EditMustahikModalProps) {
  if (!isOpen || !mustahik) return null;

  const [formData, setFormData] = useState({
    name: mustahik.name || '',
    nik: mustahik.nik || '',
    phone: mustahik.phone || '',
    address: mustahik.address || '',
    rt_rw: mustahik.rt_rw || '',
    kelurahan: mustahik.kelurahan || '',
    kecamatan: mustahik.kecamatan || '',
    desil_score: mustahik.desil_score !== undefined && mustahik.desil_score !== null ? String(mustahik.desil_score) : '',
    asnaf: mustahik.asnaf || 'Fakir Miskin',
    program: mustahik.program || '',
    monthly_income: mustahik.monthly_income ? String(mustahik.monthly_income) : '0',
    family_dependents: mustahik.family_dependents ? String(mustahik.family_dependents) : '1',
    notes: mustahik.notes || '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [changeReason, setChangeReason] = useState('');
  const [isConfirming, setIsConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState('');

  const calculateChanges = () => {
    const changes: Array<{ label: string; field: string; oldVal: string; newVal: string }> = [];
    if (formData.name.trim() !== (mustahik.name || '').trim()) {
      changes.push({ label: 'Nama Lengkap', field: 'name', oldVal: mustahik.name || '—', newVal: formData.name });
    }
    if (formData.nik.trim() !== (mustahik.nik || '').trim()) {
      changes.push({ label: 'NIK', field: 'nik', oldVal: mustahik.nik || '—', newVal: formData.nik });
    }
    if (formData.phone.trim() !== (mustahik.phone || '').trim()) {
      changes.push({ label: 'No. HP/WhatsApp', field: 'phone', oldVal: mustahik.phone || '—', newVal: formData.phone });
    }
    if (formData.address.trim() !== (mustahik.address || '').trim()) {
      changes.push({ label: 'Alamat', field: 'address', oldVal: mustahik.address || '—', newVal: formData.address });
    }
    if (formData.rt_rw.trim() !== (mustahik.rt_rw || '').trim()) {
      changes.push({ label: 'RT/RW', field: 'rt_rw', oldVal: mustahik.rt_rw || '—', newVal: formData.rt_rw });
    }
    if (formData.kelurahan.trim() !== (mustahik.kelurahan || '').trim()) {
      changes.push({ label: 'Kelurahan', field: 'kelurahan', oldVal: mustahik.kelurahan || '—', newVal: formData.kelurahan });
    }
    if (formData.kecamatan.trim() !== (mustahik.kecamatan || '').trim()) {
      changes.push({ label: 'Kecamatan', field: 'kecamatan', oldVal: mustahik.kecamatan || '—', newVal: formData.kecamatan });
    }
    if (String(formData.desil_score) !== String(mustahik.desil_score ?? '')) {
      changes.push({ label: 'Skor Desil', field: 'desil_score', oldVal: String(mustahik.desil_score || '—'), newVal: formData.desil_score });
    }
    if (formData.asnaf !== (mustahik.asnaf || 'Fakir Miskin')) {
      changes.push({ label: 'Asnaf', field: 'asnaf', oldVal: mustahik.asnaf || '—', newVal: formData.asnaf });
    }
    if (formData.program !== (mustahik.program || '')) {
      changes.push({ label: 'Program BAZNAS', field: 'program', oldVal: mustahik.program || '—', newVal: formData.program });
    }
    if (String(formData.monthly_income) !== String(mustahik.monthly_income ?? '0')) {
      changes.push({ label: 'Pendapatan Bulanan', field: 'monthly_income', oldVal: `Rp ${mustahik.monthly_income || 0}`, newVal: `Rp ${formData.monthly_income}` });
    }
    if (String(formData.family_dependents) !== String(mustahik.family_dependents ?? '1')) {
      changes.push({ label: 'Jumlah Tanggungan', field: 'family_dependents', oldVal: String(mustahik.family_dependents || 1), newVal: formData.family_dependents });
    }
    if (formData.notes.trim() !== (mustahik.notes || '').trim()) {
      changes.push({ label: 'Catatan Amil', field: 'notes', oldVal: mustahik.notes || '—', newVal: formData.notes });
    }
    return changes;
  };

  const validate = () => {
    const err: Record<string, string> = {};
    if (!formData.name.trim()) err.name = 'Nama lengkap wajib diisi.';
    if (formData.nik.trim() && !/^\d{16}$/.test(formData.nik.trim())) {
      err.nik = 'NIK harus berupa 16 digit angka.';
    }
    if (formData.desil_score) {
      const d = Number(formData.desil_score);
      if (isNaN(d) || d < 1 || d > 10) {
        err.desil_score = 'Skor desil harus antara 1 sampai 10.';
      }
    }
    if (Number(formData.monthly_income) < 0) {
      err.monthly_income = 'Pendapatan tidak boleh negatif.';
    }
    if (Number(formData.family_dependents) < 0) {
      err.family_dependents = 'Jumlah tanggungan tidak boleh negatif.';
    }
    if (!changeReason.trim()) {
      err.change_reason = 'Alasan perubahan wajib diisi untuk audit log resmi BAZNAS.';
    }
    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const handleProceedToConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setApiError('');
    if (!validate()) return;
    const diffs = calculateChanges();
    if (diffs.length === 0) {
      setApiError('Tidak ada perubahan data yang dilakukan.');
      return;
    }
    setIsConfirming(true);
  };

  const handleFinalSubmit = async () => {
    setSaving(true);
    setApiError('');
    try {
      const payload: Record<string, any> = {
        name: formData.name.trim(),
        nik: formData.nik.trim() || undefined,
        phone: formData.phone.trim() || undefined,
        address: formData.address.trim() || undefined,
        rt_rw: formData.rt_rw.trim() || undefined,
        kelurahan: formData.kelurahan.trim() || undefined,
        kecamatan: formData.kecamatan.trim() || undefined,
        desil_score: formData.desil_score ? Number(formData.desil_score) : null,
        asnaf: formData.asnaf,
        program: formData.program || undefined,
        monthly_income: Number(formData.monthly_income) || 0,
        family_dependents: Number(formData.family_dependents) || 0,
        notes: formData.notes.trim() || undefined,
        change_reason: changeReason.trim(),
      };

      const res = await api.updateMustahik(mustahik.id, payload);
      if (res.success || res.message) {
        onSaved();
        onClose();
      } else {
        throw new Error(res.message || 'Gagal menyimpan pembaruan.');
      }
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan perubahan data.');
      setIsConfirming(false);
    } finally {
      setSaving(false);
    }
  };

  const changesList = calculateChanges();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-mustahik-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-3xl bg-white shadow-2xl overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-emerald-950 px-6 py-5 text-white">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl bg-white/10 text-emerald-300">
              <Edit3 className="size-5" />
            </div>
            <div>
              <h2 id="edit-mustahik-title" className="text-xl font-black">
                {isConfirming ? 'Konfirmasi Perubahan Data' : 'Edit Informasi Mustahik'}
              </h2>
              <p className="text-xs text-emerald-200">
                {mustahik.name} · ID: {mustahik.id}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 place-items-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {apiError && (
            <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-800">
              <AlertTriangle className="size-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{apiError}</span>
            </div>
          )}

          {!isConfirming ? (
            <form id="edit-mustahik-form" onSubmit={handleProceedToConfirm} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Nama Lengkap <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                  {errors.name && <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.name}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">NIK (16 Digit)</label>
                  <input
                    type="text"
                    maxLength={16}
                    value={formData.nik}
                    onChange={(e) => setFormData({ ...formData, nik: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 font-mono"
                  />
                  {errors.nik && <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.nik}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">No. Telepon / WhatsApp</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">Asnaf</label>
                  <select
                    value={formData.asnaf}
                    onChange={(e) => setFormData({ ...formData, asnaf: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  >
                    <option value="Fakir Miskin">Fakir Miskin</option>
                    <option value="Fisabilillah">Fisabilillah</option>
                    <option value="Ibnu Sabil">Ibnu Sabil</option>
                    <option value="Muallaf">Muallaf</option>
                    <option value="Gharimin">Gharimin</option>
                    <option value="Riqab">Riqab</option>
                    <option value="Amil">Amil</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">Kecamatan</label>
                  <input
                    type="text"
                    value={formData.kecamatan}
                    onChange={(e) => setFormData({ ...formData, kecamatan: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">Kelurahan</label>
                  <input
                    type="text"
                    value={formData.kelurahan}
                    onChange={(e) => setFormData({ ...formData, kelurahan: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">Alamat Lengkap</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700">RT / RW</label>
                  <input
                    type="text"
                    placeholder="Contoh: 002/005"
                    value={formData.rt_rw}
                    onChange={(e) => setFormData({ ...formData, rt_rw: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Peringkat Desil (1–10)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={formData.desil_score}
                    onChange={(e) => setFormData({ ...formData, desil_score: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                  {errors.desil_score && <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.desil_score}</p>}
                  {/* Verified Desil Checking Link */}
                  <div className="mt-1.5 flex items-center gap-1">
                    <a
                      href="https://cekbansos.kemensos.go.id/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-900 hover:underline"
                    >
                      <span>Cek Desil Resmi (Kemensos)</span>
                      <ExternalLink className="size-3" />
                    </a>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">Program BAZNAS</label>
                  <input
                    type="text"
                    placeholder="Contoh: ZChicken, ZMart"
                    value={formData.program}
                    onChange={(e) => setFormData({ ...formData, program: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">Pendapatan Bulanan (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.monthly_income}
                    onChange={(e) => setFormData({ ...formData, monthly_income: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">Jumlah Tanggungan Keluarga</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.family_dependents}
                    onChange={(e) => setFormData({ ...formData, family_dependents: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">Catatan Amil / Evaluasi</label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              {/* Mandatory Change Reason for Audit Trail */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-1.5">
                <label className="block text-xs font-black text-emerald-950 flex items-center justify-between">
                  <span>Alasan Perubahan Data (Wajib Audit Log BAZNAS) <span className="text-rose-600">*</span></span>
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">SOP Audit Trail</span>
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Jelaskan alasan pembaruan data (contoh: Perbaikan alamat berdasarkan survey faktual P0 / Koreksi NIK sesuai KK asli)..."
                  value={changeReason}
                  onChange={(e) => setChangeReason(e.target.value)}
                  className="w-full rounded-lg border border-emerald-300 bg-white p-2.5 text-xs outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
                />
                {errors.change_reason && (
                  <p className="text-[11px] font-bold text-rose-600">{errors.change_reason}</p>
                )}
              </div>
            </form>
          ) : (
            /* Confirmation Step */
            <div className="space-y-4">
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 flex items-start gap-3">
                <ShieldAlert className="size-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-bold">Harap periksa kembali perubahan data Anda</strong>
                  <p className="mt-1 leading-relaxed">
                    Setiap perubahan akan dicatat secara permanen ke dalam riwayat audit (Audit Trail) dengan nama amil dan waktu perubahan.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden divide-y divide-slate-100">
                <div className="bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700">
                  Daftar Field yang Diubah ({changesList.length}):
                </div>
                {changesList.map((c, i) => (
                  <div key={i} className="px-4 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 sm:w-1/3">{c.label}</span>
                    <div className="flex items-center gap-2 sm:w-2/3">
                      <span className="rounded bg-rose-50 px-2 py-1 text-rose-800 line-through truncate max-w-[180px]">
                        {c.oldVal}
                      </span>
                      <ArrowRight className="size-3.5 text-slate-400 shrink-0" />
                      <span className="rounded bg-emerald-50 px-2 py-1 font-bold text-emerald-900 truncate max-w-[200px]">
                        {c.newVal}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                <span className="font-bold text-slate-700 block mb-0.5">Alasan Perubahan untuk Audit Log:</span>
                <p className="text-slate-900 italic font-medium">{changeReason}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 bg-slate-50 px-6 py-4 flex items-center justify-between">
          {!isConfirming ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
              >
                Batal
              </button>
              <button
                type="submit"
                form="edit-mustahik-form"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
              >
                Lanjutkan ke Konfirmasi
                <ArrowRight className="size-3.5" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => setIsConfirming(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition disabled:opacity-50"
              >
                Kembali Edit
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleFinalSubmit}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-6 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition disabled:opacity-50"
              >
                {saving ? (
                  'Menyimpan Perubahan…'
                ) : (
                  <>
                    <Save className="size-3.5" />
                    Simpan Perubahan Resmi
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
