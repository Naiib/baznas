'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  HandCoins,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
  X,
} from 'lucide-react';
import { api } from '@/lib/api/client';

export interface WorkflowStageControllerProps {
  mustahikId: number | string;
  currentStatus: string;
  rejectionReason?: string | null;
  onRefresh?: () => Promise<void> | void;
  className?: string;
}

export interface WorkflowStep {
  stepNum: number;
  id: string;
  label: string;
  shortLabel: string;
  status: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

export const WORKFLOW_5_STEPS: WorkflowStep[] = [
  {
    stepNum: 1,
    id: 'diajukan',
    label: 'Tahap 1: Pengajuan Masuk',
    shortLabel: '1. Pengajuan',
    status: 'Diajukan',
    icon: FileText,
    description: 'Pendaftaran berkas dan intake awal data mustahik',
  },
  {
    stepNum: 2,
    id: 'verifikasi',
    label: 'Tahap 2: Verifikasi Syarat',
    shortLabel: '2. Verifikasi',
    status: 'Verifikasi Administrasi',
    icon: FileCheck2,
    description: 'Pemeriksaan kelengkapan dokumen KTP/KK dan syarat asnaf',
  },
  {
    stepNum: 3,
    id: 'survey',
    label: 'Tahap 3: Survey Lapangan',
    shortLabel: '3. Survey',
    status: 'Survey',
    icon: Users,
    description: 'Asesmen faktual di lokasi dan verifikasi kondisi riil mustahik',
  },
  {
    stepNum: 4,
    id: 'mpzis',
    label: 'Tahap 4: Sidang MPZIS',
    shortLabel: '4. Sidang MPZIS',
    status: 'Persetujuan MPZIS',
    icon: ShieldCheck,
    description: 'Sidang pleno komisi penetapan kelayakan dan nominal bantuan',
  },
  {
    stepNum: 5,
    id: 'ppd',
    label: 'Tahap 5: Pencairan PPD',
    shortLabel: '5. Pencairan PPD',
    status: 'Pengajuan Dana (PPD)',
    icon: HandCoins,
    description: 'Pengajuan dan verifikasi pencairan dana oleh Divisi Keuangan',
  },
];

function normalizeStatusIndex(status: string): number {
  const s = (status || '').toLowerCase().trim();
  if (s.includes('selesai') || s.includes('completed')) return 6;
  if (s.includes('ppd') || s.includes('fpd') || s.includes('dana')) return 5;
  if (s.includes('mpzis') || s.includes('sidang') || s.includes('persetujuan')) return 4;
  if (s.includes('survey') || s.includes('asesmen')) return 3;
  if (s.includes('verifikasi')) return 2;
  return 1;
}

export function WorkflowStageController({
  mustahikId,
  currentStatus,
  rejectionReason,
  onRefresh,
  className = '',
}: WorkflowStageControllerProps) {
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [selectedQuickTarget, setSelectedQuickTarget] = useState<string>('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [picName, setPicName] = useState('Amil Pelaksana / Surveyor');
  const [picNotes, setPicNotes] = useState('');
  const [assessmentCompleted, setAssessmentCompleted] = useState(true);

  const currentStepNum = normalizeStatusIndex(currentStatus);
  const isCompleted = currentStepNum >= 6;
  const isRejected = currentStatus.toLowerCase() === 'ditolak';

  const handleTransition = async (targetStatus: string, reason?: string) => {
    if (!assessmentCompleted && currentStepNum === 3 && targetStatus === 'Persetujuan MPZIS') {
      setFeedback({ type: 'error', message: 'PIC Asesor harus menyelesaikan seluruh asesmen lapangan sebelum diajukan ke Sidang MPZIS.' });
      return;
    }
    try {
      setLoading(true);
      setFeedback(null);
      const fullNote = reason || `PIC: ${picName || 'Amil Penyaluran'}. ${picNotes ? `Catatan: ${picNotes}. ` : ''}Transisi alur ke ${targetStatus} telah disetujui dan notifikasi dikirimkan ke calon mustahik.`;
      await api.transitionWorkflowStage(mustahikId, {
        target_status: targetStatus,
        note: fullNote,
      });
      setFeedback({
        type: 'success',
        message: `Status berhasil diperbarui ke "${targetStatus}". Notifikasi WhatsApp otomatis dikirimkan ke calon mustahik.`,
      });
      if (onRefresh) {
        await onRefresh();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal memperbarui status tahapan.';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setLoading(false);
    }
  };

  const getNextAction = () => {
    switch (currentStepNum) {
      case 1:
        return {
          label: 'Loloskan ke Verifikasi Syarat (Tahap 2)',
          target: 'Verifikasi Administrasi',
          color: 'bg-emerald-700 hover:bg-emerald-800',
        };
      case 2:
        return {
          label: 'Verifikasi Lolos, Jadwalkan Survey Lapangan (Tahap 3)',
          target: 'Survey',
          color: 'bg-emerald-700 hover:bg-emerald-800',
        };
      case 3:
        return {
          label: 'Hasil Survey Lengkap, Ajukan ke Sidang MPZIS (Tahap 4)',
          target: 'Persetujuan MPZIS',
          color: 'bg-emerald-700 hover:bg-emerald-800',
        };
      case 4:
        return {
          label: 'Sahkan Keputusan Sidang, Ajukan Pencairan PPD (Tahap 5)',
          target: 'Pengajuan Dana (PPD)',
          color: 'bg-emerald-700 hover:bg-emerald-800',
        };
      case 5:
        return {
          label: 'Konfirmasi Dana Cair, Selesaikan Penyaluran (Tuntas)',
          target: 'Penyaluran Selesai',
          color: 'bg-teal-700 hover:bg-teal-800',
        };
      default:
        return null;
    }
  };

  const nextAction = getNextAction();

  return (
    <div className={`rounded-2xl border border-emerald-200 bg-linear-to-b from-emerald-50/60 to-white p-4 sm:p-5 shadow-xs ${className}`}>
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-emerald-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-white shadow-xs">
            <FileSpreadsheet className="size-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-black text-emerald-950">
              Alur Pengajuan &amp; Pengujian Berkas (5 Tahapan BAZNAS)
            </h3>
            <p className="text-[11px] text-emerald-800/80">
              Gunakan kontrol di bawah untuk memproses tahapan pengajuan atau menguji simulasi alur berkas.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-[11px] font-semibold text-zinc-500">Status Saat Ini:</span>
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-black ${
            isCompleted
              ? 'bg-teal-100 text-teal-800'
              : isRejected
              ? 'bg-rose-100 text-rose-800'
              : 'bg-emerald-100 text-emerald-900'
          }`}>
            <Clock className="size-3" />
            {currentStatus}
          </span>
        </div>
      </div>

      {/* 5-Step Stepper Display */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {WORKFLOW_5_STEPS.map((step) => {
          const isPassed = currentStepNum > step.stepNum;
          const isCurrent = currentStepNum === step.stepNum;
          const StepIcon = step.icon;

          return (
            <div
              key={step.id}
              className={`flex flex-col justify-between rounded-xl border p-2.5 transition-colors ${
                isCurrent
                  ? 'border-emerald-600 bg-white ring-2 ring-emerald-500/20 shadow-xs'
                  : isPassed
                  ? 'border-emerald-200 bg-emerald-50/40 text-zinc-700'
                  : 'border-zinc-200/80 bg-zinc-50/50 text-zinc-400'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className={`grid size-5.5 place-items-center rounded-full text-[10px] font-extrabold ${
                  isCurrent
                    ? 'bg-emerald-700 text-white'
                    : isPassed
                    ? 'bg-emerald-200 text-emerald-900'
                    : 'bg-zinc-200 text-zinc-500'
                }`}>
                  {isPassed ? <Check className="size-3 stroke-[3]" /> : step.stepNum}
                </span>
                <StepIcon className={`size-3.5 ${isCurrent ? 'text-emerald-700' : isPassed ? 'text-emerald-600' : 'text-zinc-400'}`} />
              </div>
              <div>
                <span className={`block text-xs font-bold leading-tight ${
                  isCurrent ? 'text-emerald-950 font-black' : isPassed ? 'text-zinc-800' : 'text-zinc-500'
                }`}>
                  {step.shortLabel}
                </span>
                <span className="mt-0.5 block text-[10px] text-zinc-500 leading-tight line-clamp-2">
                  {step.description}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* PIC Input Section & Notification Assurance */}
      {!isCompleted && !isRejected && (
        <div className="mt-4 rounded-xl border border-emerald-200/80 bg-white p-3.5 space-y-3">
          <div className="flex items-center justify-between text-xs font-black text-slate-800">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-emerald-700" />
              Input &amp; Konfirmasi PIC Tahapan
            </span>
            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Notifikasi WA Terhubung
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Nama PIC Amil Penanggung Jawab
              </label>
              <input
                type="text"
                value={picName}
                onChange={(e) => setPicName(e.target.value)}
                placeholder="Contoh: Haidar (Divisi Pemberdayaan)"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Catatan Evaluasi / Rekomendasi Tahapan
              </label>
              <input
                type="text"
                value={picNotes}
                onChange={(e) => setPicNotes(e.target.value)}
                placeholder="Catatan hasil verifikasi atau survei lapangan..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-1 border-t border-slate-100 text-[11px]">
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={assessmentCompleted}
                onChange={(e) => setAssessmentCompleted(e.target.checked)}
                className="size-4 text-emerald-600 rounded focus:ring-emerald-500"
              />
              <span>PIC telah menyelesaikan asesmen &amp; verifikasi syarat tahapan ini</span>
            </label>
            <p className="text-[10px] text-zinc-500 italic">
              Setiap kali disetujui, notifikasi WhatsApp/SMS otomatis terkirim ke calon mustahik.
            </p>
          </div>
        </div>
      )}

      {/* Action Area */}
      <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-emerald-100/80 pt-3">
        {/* Next Step Primary Button */}
        <div className="flex flex-wrap items-center gap-2">
          {nextAction && !isCompleted && !isRejected && (
            <button
              type="button"
              disabled={loading}
              onClick={() => handleTransition(nextAction.target)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer ${nextAction.color} disabled:opacity-50`}
            >
              {loading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <ArrowRight className="size-3.5" />
              )}
              {nextAction.label}
            </button>
          )}

          {isCompleted && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-800 border border-teal-200">
              <CheckCircle2 className="size-4 text-teal-700" />
              Penyaluran Bantuan Telah Selesai (LPJ Terarsip)
            </span>
          )}

          {!isCompleted && !isRejected && (
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setRejectReason('');
                setShowRejectModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 transition cursor-pointer disabled:opacity-50"
            >
              <XCircle className="size-3.5" />
              Tolak Pengajuan
            </button>
          )}
        </div>

        {/* Quick Testing Dropdown (Allows testing all 5 stages directly) */}
        <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-xl border border-zinc-200 shadow-2xs">
          <FlaskConical className="size-3.5 text-emerald-700 ml-1 shrink-0" />
          <select
            value={selectedQuickTarget}
            onChange={(e) => setSelectedQuickTarget(e.target.value)}
            disabled={loading}
            aria-label="Pilih tahapan untuk uji coba alur"
            className="rounded-lg bg-zinc-50 border border-zinc-200 px-2 py-1 text-xs font-semibold text-zinc-800 outline-none focus:ring-1 focus:ring-emerald-500"
          >
            <option value="">-- Uji Pindah Tahap (1-5) --</option>
            <option value="Diajukan">Tahap 1: Pengajuan Masuk (Diajukan)</option>
            <option value="Verifikasi Administrasi">Tahap 2: Verifikasi Syarat</option>
            <option value="Survey">Tahap 3: Survey Lapangan</option>
            <option value="Persetujuan MPZIS">Tahap 4: Sidang MPZIS</option>
            <option value="Pengajuan Dana (PPD)">Tahap 5: Pencairan PPD</option>
            <option value="Penyaluran Selesai">Penyaluran Selesai (Tuntas)</option>
          </select>
          <button
            type="button"
            disabled={!selectedQuickTarget || loading}
            onClick={() => {
              if (selectedQuickTarget) {
                handleTransition(selectedQuickTarget);
              }
            }}
            className="rounded-lg bg-zinc-800 hover:bg-zinc-900 text-white px-2.5 py-1 text-xs font-bold transition disabled:opacity-40 cursor-pointer"
          >
            Pindahkan
          </button>
        </div>
      </div>

      {/* Rejection Details Banner */}
      {isRejected && (
        <div className="mt-3 rounded-xl border border-rose-300 bg-rose-50/90 p-4 text-xs font-medium text-rose-950 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-rose-800">
            <XCircle className="size-4 text-rose-600 shrink-0" />
            <span>Pengajuan Kasus Ditolak</span>
          </div>
          <p className="text-slate-700">
            <strong>Alasan Penolakan:</strong> {rejectionReason || 'Ditolak berdasarkan verifikasi berkas dan persyaratan BAZNAS.'}
          </p>
        </div>
      )}

      {/* Feedback Messages */}
      {feedback && (
        <div className={`mt-3 rounded-xl p-2.5 text-xs font-semibold flex items-center gap-2 ${
          feedback.type === 'success'
            ? 'bg-emerald-100/80 text-emerald-900 border border-emerald-200'
            : 'bg-rose-100/80 text-rose-900 border border-rose-200'
        }`}>
          {feedback.type === 'success' ? (
            <Check className="size-4 text-emerald-700 shrink-0" />
          ) : (
            <XCircle className="size-4 text-rose-700 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Rejection Modal Dialog */}
      {showRejectModal && (
        <div role="dialog" aria-modal="true" aria-labelledby="reject-dialog-title" className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 id="reject-dialog-title" className="text-base font-black text-rose-900">Konfirmasi Penolakan Berkas</h3>
                <p className="text-xs text-slate-500 mt-0.5">SOP BAZNAS: Alasan penolakan wajib dicatat.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <label className="block text-xs font-bold text-slate-700">
                Alasan Penolakan <span className="text-rose-600">*</span>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  rows={4}
                  placeholder="Tuliskan alasan penolakan secara jelas dan rinci (contoh: Dokumen tidak valid / Domisili di luar Kota Tangerang / Tidak memenuhi kriteria asnaf / Melebihi ambang batas desil kelayakan)..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-xs outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-100"
                />
              </label>
              <p className="text-[11px] text-slate-500">
                Alasan ini akan tersimpan permanen di riwayat berkas mustahik dan dapat dilihat pada laporan audit.
              </p>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!rejectReason.trim() || loading}
                onClick={async () => {
                  const reason = rejectReason.trim();
                  if (!reason) return;
                  setShowRejectModal(false);
                  await handleTransition('Ditolak', reason);
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 transition disabled:opacity-50 cursor-pointer"
              >
                Tolak Berkas Ini
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
