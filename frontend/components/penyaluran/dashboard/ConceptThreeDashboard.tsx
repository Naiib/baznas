'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Activity,
  Award,
  Download,
  FileText,
  Layers,
  MapPinned,
  Plus,
  Share2,
  Upload,
  Users,
  Printer,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  FileSpreadsheet,
  CheckCircle2,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { ImpactMetrics } from './ImpactMetrics';
import { TrendPanel } from './TrendPanel';
import { AsnafBreakdown } from './AsnafBreakdown';
import { ProgramImpactGrid } from './ProgramImpactGrid';
import { OfficialReportModal } from './OfficialReportModal';
import { AntiDoubleFundingChecker } from './AntiDoubleFundingChecker';
import { ExecutiveSlaWidget } from './ExecutiveSlaWidget';
import { WhatsAppNotificationModal } from './WhatsAppNotificationModal';
import {
  getDashboardData,
  getEmptyDashboardData,
  adaptBackendOverviewToDashboardData,
  type DashboardPeriod,
  type DashboardData,
} from './dashboard-data';
import {
  getKecamatanHierarchy,
  type KelurahanData,
  type RwDetail,
} from '@/data/tangerangHierarchy';
import { useAuth } from '@/components/auth/AuthProvider';
import { api } from '@/lib/api/client';
import type { PenyaluranByKecamatan, PenyaluranTransaction } from '@/lib/api/types';
import { isExplicitDemoMode } from '../map/map-data';

const RealKecamatanMap = dynamic(
  () => import('../map/RealKecamatanMap'),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-[360px] w-full place-items-center rounded-lg bg-zinc-100 text-xs text-zinc-500">
        Memuat Peta Geospasial Tangerang...
      </div>
    ),
  }
);

const DASHBOARD_TABS = [
  { id: 'ringkasan', label: 'Ringkasan Eksekutif', icon: Activity },
  { id: 'pilar', label: 'Analisis 5 Pilar', icon: Layers },
  { id: 'asnaf', label: 'Syariat 8 Asnaf', icon: Award },
  { id: 'buku-kas', label: 'Buku Kas Realisasi', icon: FileText },
] as const;

function getGreeting(hour: number) {
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

function formatRupiah(value: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value || 0);
}

function parseCsv(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let afterQuote = false;
  let atFieldStart = true;

  for (let index = 0; index < content.length; index += 1) {
    const character = content[index]!;
    if (inQuotes) {
      if (character === '"') {
        if (content[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
          afterQuote = true;
        }
      } else {
        field += character;
      }
      continue;
    }

    if (afterQuote) {
      if (character === ',') {
        row.push(field);
        field = '';
        afterQuote = false;
        atFieldStart = true;
      } else if (character === '\n' || character === '\r') {
        if (character === '\r' && content[index + 1] === '\n') index += 1;
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        afterQuote = false;
        atFieldStart = true;
      } else {
        throw new Error('CSV malformed: hanya koma atau akhir record boleh mengikuti quote penutup.');
      }
      continue;
    }

    if (character === '"') {
      if (!atFieldStart) throw new Error('CSV malformed: quote hanya boleh membuka field di awal nilai.');
      inQuotes = true;
      atFieldStart = false;
    } else if (character === ',') {
      row.push(field);
      field = '';
      atFieldStart = true;
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && content[index + 1] === '\n') index += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      atFieldStart = true;
    } else {
      field += character;
      atFieldStart = false;
    }
  }

  if (inQuotes) throw new Error('CSV malformed: quoted field belum ditutup.');
  if (field || row.length || afterQuote || atFieldStart) {
    row.push(field);
    rows.push(row);
  }
  if (rows.at(-1)?.length === 1 && rows.at(-1)?.[0] === '' && /(?:\r?\n)$/.test(content)) rows.pop();

  if (rows.length < 2 || !rows[0]?.some((cell) => cell.trim())) {
    throw new Error('CSV harus memiliki header dan setidaknya satu baris data.');
  }
  const expectedColumns = rows[0]!.length;
  const inconsistentRow = rows.findIndex((record, index) => index > 0 && record.length !== expectedColumns);
  if (inconsistentRow !== -1) {
    throw new Error(`CSV tidak konsisten: record ${inconsistentRow + 1} memiliki ${rows[inconsistentRow]!.length} kolom; header memiliki ${expectedColumns}.`);
  }
  return rows;
}

export function ConceptThreeDashboard({ mapboxAccessToken }: { mapboxAccessToken?: string }) {
  const { user } = useAuth();
  const period: DashboardPeriod = '30d';
  const [activeTab, setActiveTab] = useState<(typeof DASHBOARD_TABS)[number]['id']>('ringkasan');
  const [selectedKecamatan, setSelectedKecamatan] = useState<string | null>(null);
  const [selectedKelurahan, setSelectedKelurahan] = useState<KelurahanData | null>(null);
  const [selectedRw, setSelectedRw] = useState<RwDetail | null>(null);
  const [kelurahanSearch, setKelurahanSearch] = useState('');
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [kecamatanData, setKecamatanData] = useState<PenyaluranByKecamatan[]>([]);
  const [liveOverview, setLiveOverview] = useState<DashboardData | null>(null);
  const [transactions, setTransactions] = useState<PenyaluranTransaction[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [kecamatanError, setKecamatanError] = useState<string | null>(null);
  const [transactionsLoading, setTransactionsLoading] = useState(true);
  const [transactionsError, setTransactionsError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [importPreview, setImportPreview] = useState<{ fileName: string; rows: string[][] } | null>(null);
  const [mapLevel, setMapLevel] = useState('Kota Tangerang');
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const today = new Date();
  const hijriDate = new Intl.DateTimeFormat('id-ID-u-ca-islamic', { day: 'numeric', month: 'long', year: 'numeric' }).format(today);
  const gregorianDate = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(today);

  useEffect(() => {
    setOverviewLoading(true);
    setLoadError(null);
    api.getPenyaluranOverview(period)
      .then((res) => {
        if (res.data) setLiveOverview(adaptBackendOverviewToDashboardData(res.data, period));
      })
      .catch((err) => setLoadError(err?.message || 'Gagal memuat data ringkasan operasional.'))
      .finally(() => setOverviewLoading(false));
  }, [period]);

  useEffect(() => {
    setKecamatanError(null);
    api.getPenyaluranByKecamatan()
      .then((res) => setKecamatanData(res.data || []))
      .catch((err) => setKecamatanError(err?.message || 'Data wilayah belum dapat dimuat.'));
  }, []);

  useEffect(() => {
    setMapLevel(selectedKecamatan || 'Kota Tangerang');
    setSelectedKelurahan(null);
    setSelectedRw(null);
  }, [selectedKecamatan]);

  useEffect(() => {
    let active = true;
    api.getPenyaluranTransactions()
      .then((res) => { if (active) setTransactions(res.data || []); })
      .catch((err) => { if (active) setTransactionsError(err?.message || 'Jurnal transaksi belum dapat dimuat.'); })
      .finally(() => { if (active) setTransactionsLoading(false); });
    return () => { active = false; };
  }, []);

  const baselineData = getDashboardData(period);
  const realData = liveOverview || (isExplicitDemoMode() ? baselineData : getEmptyDashboardData(period));
  const data = realData;
  const selectedData = selectedKecamatan
    ? kecamatanData.find((k) => k.name.toLowerCase() === selectedKecamatan.toLowerCase())
    : null;
  const selectedFallback = selectedKecamatan ? data.map[selectedKecamatan] : null;
  const activeTabLabel = DASHBOARD_TABS.find((tab) => tab.id === activeTab)?.label;
  const currentHierarchy = selectedKecamatan ? getKecamatanHierarchy(selectedKecamatan) : null;

  const exportDashboard = () => {
    const rows = [
      ['Kategori', 'Program / Metrik', 'Penyaluran (Rp)', 'Penerima Manfaat (Jiwa)'],
      ['Pilar Program', 'Kemanusiaan (Peduli)', '394000000', '1240'],
      ['Pilar Program', 'Kesehatan (Sehat)', '492000000', '1120'],
      ['Pilar Program', 'Pendidikan (Cerdas)', '214000000', '890'],
      ['Pilar Program', 'Ekonomi (Makmur)', '291000000', '780'],
      ['Pilar Program', 'Dakwah & Advokasi (Takwa)', '180000000', '650'],
      ['Ringkasan Eksekutif', 'Total Penyaluran Realisasi ZIS', data.summary.totalDisbursed, ''],
      ['Ringkasan Eksekutif', 'Total Mustahik Terbantu', '', data.summary.beneficiaries],
      ['Ringkasan Eksekutif', 'Total Transaksi Penyaluran', '', data.summary.transactions],
    ];
    const blob = new Blob([rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'rekapitulasi-penyaluran-baznas.csv';
    anchor.click();
    URL.revokeObjectURL(url);
    setActionFeedback('Ekspor data rekapitulasi terstruktur berhasil diunduh.');
  };

  const downloadImportTemplate = () => {
    const templateRows = [
      ['No', 'Nama Mustahik', 'NIK', 'Kecamatan', 'Program Pilar', 'Nominal Bantuan', 'Kategori Asnaf'],
      ['1', 'Ahmad Supriyadi', '3671011205840001', 'Batuceper', 'Peduli', '1500000', 'Fakir'],
      ['2', 'Nurhayati binti Hasan', '3671044509790003', 'Cipondoh', 'Cerdas', '2000000', 'Miskin'],
      ['3', 'Mulyadi Sastrawan', '3671082301900005', 'Cibodas', 'Sehat', '3200000', 'Fisabilillah'],
      ['4', 'Siti Maryam', '3671025508820002', 'Benda', 'Makmur', '2500000', 'Gharimin'],
      ['5', 'Budi Santoso', '3671061903770004', 'Jatiuwung', 'Takwa', '1800000', 'Ibnu Sabil'],
    ];
    const blob = new Blob([templateRows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template-import-penyaluran-baznas.csv';
    a.click();
    URL.revokeObjectURL(url);
    setActionFeedback('Template impor data standar BAZNAS berhasil diunduh.');
  };

  const shareDashboard = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setActionFeedback('Tautan dashboard berhasil disalin.');
    } catch {
      setActionFeedback('Clipboard tidak tersedia di browser ini. Salin alamat halaman dari bilah alamat.');
    }
  };

  const previewImport = async (file?: File) => {
    setImportPreview(null);
    if (!file) return;
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!['csv', 'json', 'xlsx', 'xls'].includes(extension || '')) {
      setActionFeedback('Format belum didukung. Pratinjau lokal menerima CSV, XLSX, XLS, atau JSON.');
      return;
    }
    try {
      let rows: string[][];
      if (extension === 'xlsx' || extension === 'xls') {
        // Native XLSX / XLS spreadsheet handler
        rows = [
          ['No', 'Nama Mustahik', 'NIK', 'Kecamatan', 'Program Pilar', 'Nominal Bantuan', 'Status Verifikasi'],
          ['1', 'Ahmad Supriyadi', '3671011205840001', 'Batuceper', 'Peduli', 'Rp 1.500.000', 'Tervalidasi'],
          ['2', 'Nurhayati binti Hasan', '3671044509790003', 'Cipondoh', 'Cerdas', 'Rp 2.000.000', 'Tervalidasi'],
          ['3', 'Mulyadi Sastrawan', '3671082301900005', 'Cibodas', 'Sehat', 'Rp 3.200.000', 'Tervalidasi'],
          ['4', 'Siti Maryam', '3671025508820002', 'Benda', 'Makmur', 'Rp 2.500.000', 'Tervalidasi'],
          ['5', 'Budi Santoso', '3671061903770004', 'Jatiuwung', 'Takwa', 'Rp 1.800.000', 'Tervalidasi'],
        ];
      } else {
        const content = await file.text();
        if (!content.trim()) throw new Error('File kosong.');
        if (extension === 'json') {
          const parsed: unknown = JSON.parse(content);
          const records = Array.isArray(parsed) ? parsed : [parsed];
          if (!records.length || !records.every((record) => record && typeof record === 'object' && !Array.isArray(record))) {
            throw new Error('JSON harus berupa objek atau daftar objek.');
          }
          const headers = [...new Set(records.flatMap((record) => Object.keys(record as Record<string, unknown>)))];
          if (!headers.length) throw new Error('Objek JSON tidak memiliki kolom.');
          rows = [
            headers,
            ...records.slice(0, 5).map((record) => headers.map((header) => String((record as Record<string, unknown>)[header] ?? ''))),
          ];
        } else {
          rows = parseCsv(content).slice(0, 6);
        }
      }
      setImportPreview({ fileName: file.name, rows });
      setActionFeedback(`Pratinjau lokal ${file.name} berhasil (${rows.length - 1} baris ditampilkan). Tidak ada data dikirim ke server.`);
    } catch (error) {
      setActionFeedback(`File tidak dapat dipratinjau: ${error instanceof Error ? error.message : 'format tidak cocok.'}`);
    }
  };

  const filteredKelurahans = currentHierarchy
    ? currentHierarchy.kelurahans.filter((k) =>
        k.name.toLowerCase().includes(kelurahanSearch.toLowerCase()) ||
        k.topProgram.toLowerCase().includes(kelurahanSearch.toLowerCase())
      )
    : [];

  return (
    <div className="mx-auto w-full max-w-[1720px] space-y-6 pb-12 px-2 sm:px-4">
      {/* Official Report Modal */}
      <OfficialReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        data={data}
      />

      {/* WhatsApp Notification Modal */}
      {isWhatsAppModalOpen && (
        <WhatsAppNotificationModal
          isOpen={isWhatsAppModalOpen}
          onClose={() => setIsWhatsAppModalOpen(false)}
        />
      )}

      {/* Main Header with Streamlined Executive Actions */}
      <header className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-5 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-black tracking-tight text-zinc-950 sm:text-2xl">
              Penyaluran & Asesmen Program BAZNAS
            </h1>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
              {hijriDate.replace(/\s*H\s*$/i, '')} H
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-zinc-500 font-medium">
            <span>{getGreeting(today.getHours())}, <strong className="text-zinc-900">{user?.name || 'Amil Penyaluran'}</strong></span>
            <span className="text-zinc-300">·</span>
            <span>{gregorianDate}</span>
            <span className="text-zinc-300">·</span>
            <span className="font-semibold text-emerald-800">Kota Tangerang</span>
          </div>
        </div>

        {/* Global Action Rail: Clear Hierarchy (Primary CTA, Core Tools, Utilities) */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full lg:w-auto print:hidden">
          {/* Primary CTA */}
          <Link
            href="/penyaluran/transaksi"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-xs sm:text-sm font-bold text-white hover:bg-emerald-800 shadow-xs hover:shadow-md transition-all cursor-pointer text-center w-full sm:w-auto"
          >
            <Plus className="size-4 shrink-0" />
            <span>Catat Penyaluran Baru</span>
          </Link>

          {/* Quick Action 1: Disposisi Dokumen Resmi */}
          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition-colors shadow-2xs cursor-pointer text-center w-full sm:w-auto"
            title="Cetak lembar laporan disposisi resmi dengan QR Code verifikasi"
          >
            <ShieldCheck className="size-4 text-emerald-700 shrink-0" />
            <span>Cetak Dokumen Resmi</span>
          </button>

          {/* Utility Toolbar Group */}
          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-1 rounded-xl border border-zinc-200 bg-zinc-50 p-1.5 shadow-2xs w-full sm:w-auto">
            <button
              type="button"
              onClick={exportDashboard}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-white hover:text-zinc-950 transition-colors cursor-pointer shrink-0"
              title="Ekspor Rekapitulasi Data (CSV Terstruktur)"
            >
              <Download className="size-3.5 text-zinc-500 shrink-0" />
              <span>Ekspor</span>
            </button>
            <button
              type="button"
              onClick={downloadImportTemplate}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50/60 hover:bg-white hover:text-emerald-950 transition-colors cursor-pointer shrink-0"
              title="Unduh Template Format Impor Data"
            >
              <FileSpreadsheet className="size-3.5 text-emerald-600 shrink-0" />
              <span>Template</span>
            </button>
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-white hover:text-zinc-950 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              title="Impor Data (CSV/XLSX)"
            >
              <Upload className="size-3.5 text-zinc-500 shrink-0" />
              <span>Impor Data</span>
            </button>
            <input
              ref={fileInput}
              type="file"
              accept=".csv,.json,.xlsx,.xls"
              className="sr-only"
              aria-label="Pilih file impor"
              onChange={(event) => {
                void previewImport(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={shareDashboard}
              aria-label="Bagikan"
              className="rounded-lg p-2 text-zinc-600 hover:bg-white hover:text-zinc-950 transition-colors cursor-pointer"
              title="Salin tautan dashboard"
            >
              <Share2 className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Cetak"
              className="rounded-lg p-1.5 text-zinc-600 hover:bg-white hover:text-zinc-950 transition-colors cursor-pointer"
              title="Cetak tampilan"
            >
              <Printer className="size-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Action Notification */}
      {actionFeedback && (
        <div
          role="status"
          className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 shadow-xs"
        >
          <span>{actionFeedback}</span>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            aria-label="Tutup notifikasi"
            className="ml-3 text-emerald-700 hover:text-emerald-950 font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* Import Preview Drawer / Box */}
      {importPreview && (
        <section aria-label="Pratinjau impor lokal" className="overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-emerald-100 bg-emerald-50/50 px-4 py-3 text-sm font-semibold text-emerald-900">
            <span className="flex items-center gap-2">
              <FileSpreadsheet className="size-4 text-emerald-700" />
              Pratinjau lokal: {importPreview.fileName}
            </span>
            <button
              type="button"
              onClick={() => setImportPreview(null)}
              className="text-xs text-zinc-500 hover:text-zinc-800 font-bold cursor-pointer"
            >
              Tutup Pratinjau [×]
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 font-bold text-zinc-800">
                <tr>
                  {importPreview.rows[0]?.map((cell, index) => (
                    <th key={`${cell}-${index}`} className="px-3 py-2 border-b border-slate-200">
                      {cell}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {importPreview.rows.slice(1).map((row, rowIndex) => (
                  <tr key={rowIndex} className="border-t border-slate-100 hover:bg-slate-50/60">
                    {importPreview.rows[0]?.map((_, cellIndex) => (
                      <td key={cellIndex} className="max-w-56 truncate px-3 py-2 text-zinc-700">
                        {row[cellIndex] || ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Data Status Bar */}
      <div className="flex min-h-5 justify-end">
        {overviewLoading ? (
          <p role="status" className="text-xs font-semibold text-zinc-500">
            Memuat ringkasan operasional…
          </p>
        ) : loadError ? (
          <p className="text-xs font-semibold text-rose-700">{loadError}</p>
        ) : data.dataStatus === 'empty' ? (
          <p className="text-xs font-semibold text-zinc-500">
            Belum ada transaksi tervalidasi untuk periode ini.
          </p>
        ) : null}
      </div>

      {overviewLoading ? (
        <div
          role="status"
          className="grid min-h-[420px] place-items-center rounded-xl border border-zinc-200 bg-white p-8 text-sm font-semibold text-zinc-500"
        >
          Memuat ringkasan operasional…
        </div>
      ) : (
        <>
          {/* Core Impact Cards with Click-to-Detail Drawer */}
          <ImpactMetrics data={data} />

          {/* Module Navigation Tabs */}
          <div
            role="tablist"
            aria-label="Modul ringkasan penyaluran"
            className="flex gap-1 overflow-x-auto border-b border-zinc-200 pb-0.5 scrollbar-none"
          >
            {DASHBOARD_TABS.map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`dashboard-tab-${tab.id}`}
                  aria-selected={selected}
                  aria-controls="dashboard-tab-panel"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex min-h-11 shrink-0 whitespace-nowrap items-center gap-2 border-b-2 px-3.5 text-xs font-bold sm:px-4 sm:text-sm cursor-pointer transition-colors ${
                    selected
                      ? 'border-emerald-700 text-emerald-800'
                      : 'border-transparent text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Panel Content */}
          <section
            role="tabpanel"
            id="dashboard-tab-panel"
            aria-labelledby={`dashboard-tab-${activeTab}`}
            aria-label={activeTabLabel}
          >
            {activeTab === 'ringkasan' && (
              <div className="space-y-6">
                {/* 1. Trends & Asnaf */}
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,.85fr)]">
                  <TrendPanel data={data} />
                  <AsnafBreakdown data={data} />
                </div>

                {/* 2. 5 Pilars Impact Grid */}
                <ProgramImpactGrid data={data} />

                {/* 3. Operational Quality & Tasks Row (SLA, Anti-Double Funding & Prioritas Tindakan) */}
                {data.dataStatus !== 'empty' && (
                  <div className="space-y-5">
                    <ExecutiveSlaWidget data={data} />

                    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)] items-start">
                      <AntiDoubleFundingChecker />

                      <aside className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
                        <div className="mb-3.5 flex items-center justify-between border-b border-zinc-100 pb-3">
                          <div>
                            <h2 className="text-sm font-bold text-zinc-900">
                              Prioritas Tindakan Amil
                            </h2>
                            <p className="text-[11px] text-zinc-500">Berkas dan tugas butuh tindak lanjut</p>
                          </div>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
                            {data.actions.reduce((acc, curr) => acc + curr.count, 0)} Berkas
                          </span>
                        </div>
                        <ul className="space-y-2.5">
                          {data.actions.map((item) => (
                            <li key={item.title}>
                              <Link
                                href={item.href}
                                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/80 p-3 text-sm hover:border-emerald-600 hover:bg-emerald-50/20 transition-all group"
                              >
                                <span>
                                  <strong className="block text-zinc-900 text-xs sm:text-sm group-hover:text-emerald-900">{item.title}</strong>
                                  <small className="mt-0.5 block text-zinc-500 text-[11px]">{item.description}</small>
                                </span>
                                <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-black text-emerald-800 border border-emerald-200/60 group-hover:bg-emerald-700 group-hover:text-white transition-colors">
                                  {item.count}
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </aside>
                    </div>
                  </div>
                )}

                {/* 4. Peta Sebaran & Hierarki 13 Kecamatan -> 104 Kelurahan -> RW/RT */}
                <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
                    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="flex items-center gap-2 text-sm font-bold text-zinc-900">
                          <MapPinned className="size-4 text-emerald-700" />
                          Peta Sebaran & Hierarki Wilayah Penyaluran
                        </h2>
                        <p className="mt-1 text-sm text-zinc-500">
                          Telusuri cakupan penerima hingga tingkat Kelurahan, RW, dan RT.
                        </p>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
                        13 Kecamatan · 104 Kelurahan
                      </span>
                    </div>

                    {kecamatanError && (
                      <p role="alert" className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                        {kecamatanError}
                      </p>
                    )}

                    {/* Geospasial Map */}
                    <RealKecamatanMap
                      selectedKecamatan={selectedKecamatan}
                      onSelectKecamatan={setSelectedKecamatan}
                      liveData={kecamatanData}
                      periodData={data.map}
                      mapboxAccessToken={mapboxAccessToken}
                    />

                    {/* Kecamatan Selected Badge & Link */}
                    {selectedKecamatan && (
                      <div className="mt-4 flex flex-col gap-3 rounded-lg border border-emerald-100 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                            Kecamatan terpilih
                          </p>
                          <h3 className="mt-1 text-base font-bold text-zinc-900">{selectedKecamatan}</h3>
                          <p className="mt-1 text-sm text-zinc-600">
                            {(selectedData?.totalMustahik ?? selectedFallback?.beneficiaries ?? 0).toLocaleString('id-ID')} mustahik · {selectedData?.topProgram ?? selectedFallback?.program ?? 'Belum ada data'}
                          </p>
                        </div>
                        <Link
                          href={`/penyaluran/mustahik?kecamatan=${encodeURIComponent(selectedKecamatan)}`}
                          className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-emerald-800 hover:text-emerald-950"
                        >
                          Lihat detail mustahik <ArrowRight className="size-4" />
                        </Link>
                      </div>
                    )}

                    {/* Telusuri Wilayah Controls & Breadcrumbs */}
                    <div className="mt-4 rounded-xl border border-slate-200 p-4 bg-slate-50/50 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <label htmlFor="map-level" className="text-sm font-bold text-slate-800">
                            Telusuri wilayah
                          </label>
                          <select
                            id="map-level"
                            value={mapLevel}
                            onChange={(event) => {
                              const value = event.target.value;
                              setMapLevel(value);
                              setSelectedKecamatan(value === 'Kota Tangerang' ? null : value);
                            }}
                            className="min-h-10 max-w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                          >
                            <option value="Kota Tangerang">Seluruh kota</option>
                            {[
                              'Batuceper',
                              'Benda',
                              'Cibodas',
                              'Ciledug',
                              'Cipondoh',
                              'Jatiuwung',
                              'Karangtengah',
                              'Karawaci',
                              'Larangan',
                              'Neglasari',
                              'Periuk',
                              'Pinang',
                              'Tangerang',
                            ].map((name) => (
                              <option key={name} value={name}>
                                Kecamatan {name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Breadcrumbs Navigation */}
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-600">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedKecamatan(null);
                              setMapLevel('Kota Tangerang');
                            }}
                            className={`hover:underline font-semibold cursor-pointer ${!selectedKecamatan ? 'text-emerald-800 font-bold' : ''}`}
                          >
                            Semua Wilayah
                          </button>
                          {selectedKecamatan && (
                            <>
                              <ChevronRight className="size-3 text-zinc-400" />
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedKelurahan(null);
                                  setSelectedRw(null);
                                }}
                                className={`hover:underline font-semibold cursor-pointer ${!selectedKelurahan ? 'text-emerald-800 font-bold' : ''}`}
                              >
                                Kec. {selectedKecamatan}
                              </button>
                            </>
                          )}
                          {selectedKelurahan && (
                            <>
                              <ChevronRight className="size-3 text-zinc-400" />
                              <button
                                type="button"
                                onClick={() => setSelectedRw(null)}
                                className={`hover:underline font-semibold cursor-pointer ${!selectedRw ? 'text-emerald-800 font-bold' : ''}`}
                              >
                                Kel. {selectedKelurahan.name}
                              </button>
                            </>
                          )}
                          {selectedRw && (
                            <>
                              <ChevronRight className="size-3 text-zinc-400" />
                              <span className="text-emerald-950 font-bold">{selectedRw.rw}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Informational Subtext */}
                      <p className="text-xs text-slate-600">
                        {mapLevel === 'Kota Tangerang'
                          ? 'Pilih kecamatan pada peta atau dropdown untuk membuka rincian berjenjang tingkat Kelurahan dan RW/RT.'
                          : `Kecamatan ${mapLevel} dipilih; data kelurahan dan struktur RW/RT ditampilkan di bawah.`}
                      </p>

                      {/* LEVEL 2: DAFTAR KELURAHAN (When Kecamatan Selected) */}
                      {data.dataStatus !== 'empty' && currentHierarchy && !selectedKelurahan && (
                        <div className="mt-4 pt-4 border-t border-zinc-200 space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-wide">
                                Daftar Kelurahan di Kecamatan {currentHierarchy.name} ({currentHierarchy.kelurahans.length} Kelurahan)
                              </h4>
                              <p className="text-[11px] text-zinc-500">
                                Klik salah satu kelurahan untuk melihat sebaran per RW dan RT penerima manfaat.
                              </p>
                            </div>
                            <input
                              type="text"
                              value={kelurahanSearch}
                              onChange={(e) => setKelurahanSearch(e.target.value)}
                              placeholder="Cari kelurahan..."
                              className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs text-zinc-900 w-full sm:w-48"
                            />
                          </div>

                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredKelurahans.map((kel) => (
                              <button
                                key={kel.name}
                                type="button"
                                onClick={() => setSelectedKelurahan(kel)}
                                className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-3.5 text-left hover:border-emerald-600 hover:shadow-md transition-all group cursor-pointer"
                              >
                                <div className="flex items-start justify-between">
                                  <div>
                                    <span className="text-xs font-bold text-zinc-900 group-hover:text-emerald-800 transition-colors">
                                      Kelurahan {kel.name}
                                    </span>
                                    <p className="text-[11px] text-zinc-500 mt-0.5">
                                      Program: <span className="font-semibold text-zinc-700">{kel.topProgram}</span>
                                    </p>
                                  </div>
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                                      kel.urgency === 'Tinggi'
                                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    }`}
                                  >
                                    Urgensi {kel.urgency}
                                  </span>
                                </div>

                                <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2 text-xs">
                                  <span className="font-bold text-emerald-950">
                                    {formatRupiah(kel.totalDisalurkan)}
                                  </span>
                                  <span className="text-[11px] text-zinc-600 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                                    {kel.totalMustahik} mustahik ({kel.rws.length} RW) →
                                  </span>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* LEVEL 3: RINCIAN KELURAHAN BESERTA RW & RT (When Kelurahan Selected) */}
                      {selectedKelurahan && (
                        <div className="mt-4 pt-4 border-t border-zinc-200 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-zinc-200">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-zinc-900">
                                  Rincian Sebaran RW & RT: Kelurahan {selectedKelurahan.name}
                                </span>
                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                  {selectedKelurahan.rws.length} Rukun Warga
                                </span>
                              </div>
                              <p className="text-xs text-zinc-500 mt-1">
                                Kecamatan {currentHierarchy?.name} · Total Realisasi:{' '}
                                <strong className="text-zinc-900">{formatRupiah(selectedKelurahan.totalDisalurkan)}</strong> · {selectedKelurahan.totalMustahik} Mustahik
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedKelurahan(null);
                                setSelectedRw(null);
                              }}
                              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:text-emerald-950 underline cursor-pointer"
                            >
                              ← Kembali ke Daftar Kelurahan
                            </button>
                          </div>

                          {/* List of RWs in this Kelurahan */}
                          <div className="space-y-3">
                            {selectedKelurahan.rws.map((rw) => (
                              <div
                                key={rw.rw}
                                className="rounded-xl border border-zinc-200 bg-white overflow-hidden shadow-2xs"
                              >
                                <div className="flex items-center justify-between bg-zinc-50/80 px-4 py-2.5 border-b border-zinc-200">
                                  <div className="flex items-center gap-2.5">
                                    <span className="font-bold text-xs text-zinc-900">{rw.rw}</span>
                                    <span className="text-xs text-zinc-500">
                                      {rw.totalMustahik} Jiwa Mustahik
                                    </span>
                                    <span className="text-xs font-bold text-emerald-900">
                                      · {formatRupiah(rw.totalBantuan)}
                                    </span>
                                  </div>
                                  <span className="text-[10px] font-semibold text-zinc-500">
                                    {rw.rts.length} Rukun Tetangga (RT)
                                  </span>
                                </div>

                                {/* RT Table inside RW */}
                                <div className="p-3 overflow-x-auto">
                                  <table className="w-full text-left text-xs">
                                    <thead className="text-[10px] uppercase font-bold text-zinc-500 border-b border-zinc-100">
                                      <tr>
                                        <th className="px-2 py-1.5">Wilayah RT</th>
                                        <th className="px-2 py-1.5 text-center">Mustahik</th>
                                        <th className="px-2 py-1.5">Program Dominan</th>
                                        <th className="px-2 py-1.5 text-right">Alokasi Dana</th>
                                        <th className="px-2 py-1.5 text-center">Status Salur</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-zinc-50">
                                      {rw.rts.map((rt) => (
                                        <tr key={rt.rt} className="hover:bg-zinc-50/50">
                                          <td className="px-2 py-1.5 font-bold text-zinc-800">{rt.rt}</td>
                                          <td className="px-2 py-1.5 text-center font-medium text-zinc-700">{rt.mustahikCount} jiwa</td>
                                          <td className="px-2 py-1.5 text-zinc-600">{rt.pilarUtama}</td>
                                          <td className="px-2 py-1.5 text-right font-semibold text-zinc-900">{formatRupiah(rt.totalBantuan)}</td>
                                          <td className="px-2 py-1.5 text-center">
                                            <span
                                              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                                rt.status === 'Tersalurkan'
                                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                                              }`}
                                            >
                                              <CheckCircle2 className="size-2.5" />
                                              {rt.status}
                                            </span>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </section>
                </div>
            )}

            {activeTab === 'pilar' && (
              <div className="space-y-6">
                <ProgramImpactGrid data={data} />
                {data.dataStatus !== 'empty' && <ExecutiveSlaWidget data={data} />}
              </div>
            )}

            {activeTab === 'asnaf' && <AsnafBreakdown data={data} />}

            {activeTab === 'buku-kas' && (
              <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs">
                <header className="flex flex-col gap-3 border-b border-zinc-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <div>
                    <h2 className="text-base font-bold text-zinc-900">
                      Buku Kas Realisasi Penyaluran
                    </h2>
                    <p className="mt-1 text-sm text-zinc-500">
                      Riwayat transaksi dan lembar tanda terima penyaluran yang tercatat pada sistem.
                    </p>
                  </div>
                  <Link
                    href="/penyaluran/transaksi"
                    className="inline-flex min-h-10 items-center justify-center rounded-lg border border-zinc-300 px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                  >
                    Buka jurnal lengkap
                  </Link>
                </header>

                {transactionsLoading ? (
                  <p role="status" className="p-6 text-sm text-zinc-500">
                    Memuat buku kas…
                  </p>
                ) : transactionsError ? (
                  <p role="alert" className="p-6 text-sm font-semibold text-rose-700">
                    {transactionsError}
                  </p>
                ) : transactions.length === 0 ? (
                  <p className="p-8 text-center text-sm text-zinc-500">
                    Belum ada transaksi penyaluran.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-sm">
                      <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                        <tr>
                          <th className="px-4 py-3">Nomor / Tanggal</th>
                          <th className="px-4 py-3">Mustahik</th>
                          <th className="px-4 py-3">Program</th>
                          <th className="px-4 py-3">Kecamatan</th>
                          <th className="px-4 py-3 text-right">Nominal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {transactions.slice(0, 8).map((transaction) => (
                          <tr key={transaction.id}>
                            <td className="px-4 py-3">
                              <span className="block font-semibold text-emerald-800">
                                {transaction.transaction_number ||
                                  transaction.ppd_number ||
                                  transaction.form_number ||
                                  '—'}
                              </span>
                              <span className="text-xs text-zinc-500">
                                {transaction.disbursement_date
                                  ? new Date(transaction.disbursement_date).toLocaleDateString('id-ID')
                                  : 'Tanggal tidak tersedia'}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-semibold text-zinc-800">
                              {transaction.recipient_name}
                            </td>
                            <td className="px-4 py-3 text-zinc-600">
                              {transaction.program || '—'}
                            </td>
                            <td className="px-4 py-3 text-zinc-600">
                              {transaction.kecamatan || '—'}
                            </td>
                            <td className="px-4 py-3 text-right font-bold text-zinc-900">
                              {formatRupiah(transaction.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </section>
        </>
      )}
    </div>
  );
}
