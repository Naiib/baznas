'use client';

import React, { useState } from 'react';
import { X, Send, MessageSquare, CheckCheck, Clock, Phone } from 'lucide-react';

interface WhatsAppNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NotificationTemplate {
  id: string;
  title: string;
  stage: string;
  body: string;
}

const TEMPLATES: NotificationTemplate[] = [
  {
    id: 'intake',
    title: 'Pendaftaran Diterima & Verifikasi Berkas',
    stage: 'Verifikasi Administrasi',
    body: `Assalamu'alaikum Wr. Wb.

Yth. Bapak/Ibu {nama},
Permohonan bantuan program {program} Anda dengan Nomor Berkas {no_berkas} telah BERHASIL DITERIMA oleh SIM Penyaluran BAZNAS Kota Tangerang.

Petugas kami sedang melakukan verifikasi kelengkapan berkas administrasi dan pemadanan data kependudukan.

Lacak perkembangan pengajuan secara mandiri melalui:
https://portal.agentivesolution.id/cek-pengajuan

Wassalamu'alaikum Wr. Wb.
BAZNAS Kota Tangerang — Badan Amil Zakat Nasional`,
  },
  {
    id: 'survey',
    title: 'Penetapan Jadwal Survei Lapangan Faktual',
    stage: 'Survei Lapangan',
    body: `Assalamu'alaikum Wr. Wb.

Yth. Bapak/Ibu {nama},
Tim Asesor Survei Faktual Lapangan BAZNAS Kota Tangerang dijadwalkan berkunjung ke kediaman Anda di {kelurahan}, {kecamatan} pada:

📅 Hari/Tgl: {tgl_survei}
⏰ Estimasi: 09.00 - 14.00 WIB
Petugas: Tim Penyaluran BAZNAS (Ber-ID Card Resmi)

Mohon siapkan KTP dan Kartu Keluarga (KK) asli. Seluruh layanan BAZNAS adalah 100% BEBAS BIAYA.

Wassalamu'alaikum Wr. Wb.`,
  },
  {
    id: 'approved',
    title: 'Permohonan Bantuan Disetujui & Rekomendasi Terbit',
    stage: 'Disetujui Pimpinan',
    body: `Assalamu'alaikum Wr. Wb.

Alhamdulillah, Bapak/Ibu {nama}.
Permohonan bantuan Anda ({no_berkas}) pada program {program} telah DISETUJUI oleh Pimpinan BAZNAS Kota Tangerang dengan nominal bantuan rekomendasi sebesar {nominal}.

Dokumen Surat Keputusan dan Perintah Pencairan Dana (PPD) sedang diterbitkan untuk diproses ke kasir perbendaharaan.

Wassalamu'alaikum Wr. Wb.`,
  },
  {
    id: 'disbursed',
    title: 'Dana Bantuan Siap Dicairkan (PPD Realisasi)',
    stage: 'Pencairan Dana',
    body: `Assalamu'alaikum Wr. Wb.

Yth. Bapak/Ibu {nama},
Dana bantuan BAZNAS Kota Tangerang sebesar {nominal} SIAP DICAIRKAN.

Silakan hadir membawa KTP & KK asli ke:
📍 Kantor BAZNAS Kota Tangerang
Gedung MUI Lt. 2, Jl. Satria Sudirman No. 1
Jam Operasional: Senin - Jumat (09.00 - 15.00 WIB)

Atau dana ditransfer ke rekening BJB Syariah terdaftar tanpa potongan apapun.

Wassalamu'alaikum Wr. Wb.`,
  },
];

const RECENT_APPLICANTS = [
  { nama: 'Ahmad Supriyadi', phone: '081289123456', no_berkas: 'BAZ.KT-2-PK-261023-0001', program: 'Tangerang Peduli', kecamatan: 'Batuceper', kelurahan: 'Batuceper', nominal: 'Rp 1.500.000' },
  { nama: 'Nurhayati binti Hasan', phone: '085712345678', no_berkas: 'BAZ.KT-2-PK-261023-0002', program: 'Tangerang Cerdas', kecamatan: 'Cipondoh', kelurahan: 'Kenanga', nominal: 'Rp 2.000.000' },
  { nama: 'Mulyadi Sastrawan', phone: '081398765432', no_berkas: 'BAZ.KT-2-PK-261011-0001', program: 'Tangerang Sehat', kecamatan: 'Cibodas', kelurahan: 'Cibodasari', nominal: 'Rp 3.200.000' },
  { nama: 'Siti Maryam', phone: '087811223344', no_berkas: 'BAZ.KT-2-PK-261010-0004', program: 'Tangerang Makmur', kecamatan: 'Benda', kelurahan: 'Belendung', nominal: 'Rp 2.500.000' },
];

export function WhatsAppNotificationModal({ isOpen, onClose }: WhatsAppNotificationModalProps) {
  const defaultApplicant = RECENT_APPLICANTS[0] ?? {
    nama: 'Ahmad Supriyadi',
    phone: '081289123456',
    no_berkas: 'BAZ.KT-2-PK-261023-0001',
    program: 'Tangerang Peduli',
    kecamatan: 'Batuceper',
    kelurahan: 'Batuceper',
    nominal: 'Rp 1.500.000',
  };
  const [selectedApplicant, setSelectedApplicant] = useState(defaultApplicant);
  const [selectedTemplateId, setSelectedTemplateId] = useState('survey');
  const [customPhone, setCustomPhone] = useState(defaultApplicant.phone);
  const [sendStatus, setSendStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [dispatchLogs, setDispatchLogs] = useState<Array<{ id: string; target: string; time: string; status: string }>>([
    { id: 'WA-MSG-9812', target: '081289123456 (Ahmad Supriyadi)', time: '26 Okt 2026 14:22', status: 'Dibaca' },
    { id: 'WA-MSG-9808', target: '085712345678 (Nurhayati)', time: '26 Okt 2026 10:15', status: 'Terkirim' },
  ]);

  if (!isOpen) return null;

  const template = TEMPLATES.find((t) => t.id === selectedTemplateId) ?? TEMPLATES[0] ?? {
    id: 'intake',
    title: 'Pendaftaran Diterima & Verifikasi Berkas',
    stage: 'Verifikasi Administrasi',
    body: "Assalamu'alaikum Wr. Wb.",
  };

  const renderedMessage = (template.body || '')
    .replace('{nama}', selectedApplicant.nama)
    .replace('{no_berkas}', selectedApplicant.no_berkas)
    .replace('{program}', selectedApplicant.program)
    .replace('{kecamatan}', selectedApplicant.kecamatan)
    .replace('{kelurahan}', selectedApplicant.kelurahan)
    .replace('{nominal}', selectedApplicant.nominal)
    .replace('{tgl_survei}', 'Rabu, 28 Oktober 2026');

  const handleSend = () => {
    setSendStatus('sending');
    setTimeout(() => {
      setSendStatus('sent');
      const newLog = {
        id: `WA-MSG-${Math.floor(1000 + Math.random() * 9000)}`,
        target: `${customPhone} (${selectedApplicant.nama})`,
        time: 'Baru saja',
        status: 'Terkirim (Centang Dua)',
      };
      setDispatchLogs((prev) => [newLog, ...prev]);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-2xl bg-white shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 bg-emerald-800 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-700 text-white">
              <MessageSquare className="size-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-white">WhatsApp Notification Gateway Mustahik</h2>
              <p className="text-[11px] text-emerald-200">Pengiriman Pembaruan Otomatis Status Pengajuan via WhatsApp Resmi BAZNAS</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-emerald-200 hover:bg-emerald-700 hover:text-white cursor-pointer"
            aria-label="Tutup"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Penerima & Pemohon */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">
                Pilih Pemohon Mustahik:
              </label>
              <select
                className="w-full rounded-lg border border-zinc-300 p-2 text-xs font-medium focus:border-emerald-600 focus:outline-hidden"
                value={selectedApplicant.no_berkas}
                onChange={(e) => {
                  const found = RECENT_APPLICANTS.find((a) => a.no_berkas === e.target.value);
                  if (found) {
                    setSelectedApplicant(found);
                    setCustomPhone(found.phone);
                    setSendStatus('idle');
                  }
                }}
              >
                {RECENT_APPLICANTS.map((app) => (
                  <option key={app.no_berkas} value={app.no_berkas}>
                    {app.nama} — {app.program} ({app.no_berkas})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">
                Nomor WhatsApp Tujuan:
              </label>
              <div className="relative">
                <Phone className="absolute left-2.5 top-2.5 size-3.5 text-zinc-400" />
                <input
                  type="text"
                  value={customPhone}
                  onChange={(e) => setCustomPhone(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 pl-8 pr-3 py-1.5 text-xs font-mono font-bold focus:border-emerald-600 focus:outline-hidden"
                  placeholder="08xxxxxxxxxx"
                />
              </div>
            </div>
          </div>

          {/* Template Notifikasi */}
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-2">
              Pilih Template Notifikasi Tahapan:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setSelectedTemplateId(tpl.id);
                    setSendStatus('idle');
                  }}
                  className={`text-left p-3 rounded-xl border text-xs transition-colors cursor-pointer ${
                    selectedTemplateId === tpl.id
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold'
                      : 'border-zinc-200 hover:bg-zinc-50 text-zinc-700'
                  }`}
                >
                  <span className="block text-[10px] uppercase tracking-wide font-black text-emerald-700 mb-0.5">
                    {tpl.stage}
                  </span>
                  <span>{tpl.title}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Live Message Preview Bubble */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-zinc-700">
                Pratinjau Pesan WhatsApp (Sisi Penerima):
              </label>
              <span className="text-[10px] text-zinc-500 font-mono">Format Markdown WhatsApp Didukung</span>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 font-sans text-xs text-zinc-800 whitespace-pre-line leading-relaxed shadow-inner">
              <div className="rounded-lg bg-white p-3.5 shadow-xs border border-emerald-100 border-l-4 border-l-emerald-600 space-y-2">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-1.5 text-[11px] text-zinc-500">
                  <span className="font-bold text-emerald-800">BAZNAS Kota Tangerang Official</span>
                  <span className="flex items-center gap-1 text-[10px]">
                    <Clock className="size-3 text-zinc-400" />
                    Sekarang
                  </span>
                </div>
                <div>{renderedMessage}</div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-zinc-200">
            <div className="flex items-center gap-2 text-xs">
              {sendStatus === 'sent' ? (
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 bg-emerald-100 px-3 py-1.5 rounded-lg">
                  <CheckCheck className="size-4 text-emerald-600" />
                  Notifikasi Terkirim Sukses ke {customPhone}
                </span>
              ) : sendStatus === 'sending' ? (
                <span className="text-zinc-500 italic">Mengirimkan ke gateway WhatsApp...</span>
              ) : (
                <span className="text-zinc-500 text-[11px]">Gateway status: <strong className="text-emerald-700">Online & Terhubung</strong></span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSend}
                disabled={sendStatus === 'sending'}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
              >
                <Send className="size-3.5" />
                <span>{sendStatus === 'sent' ? 'Kirim Ulang Notifikasi' : 'Kirim Notifikasi WA Sekarang'}</span>
              </button>
            </div>
          </div>

          {/* Log Riwayat Dispatch Terakhir */}
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">
              Riwayat Pengiriman Notifikasi Terakhir
            </h4>
            <div className="space-y-1.5">
              {dispatchLogs.map((log) => (
                <div key={log.id} className="flex items-center justify-between text-xs bg-white p-2 rounded-lg border border-zinc-200">
                  <span className="font-mono text-[11px] text-zinc-500">{log.id}</span>
                  <span className="font-medium text-zinc-800">{log.target}</span>
                  <span className="text-zinc-400 text-[11px]">{log.time}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                    <CheckCheck className="size-3 text-emerald-600" />
                    {log.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
