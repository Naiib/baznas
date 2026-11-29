'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  ExternalLink,
  FileText,
  FileUp,
  HeartHandshake,
  Info,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api/client';
import { KECAMATAN, KELURAHAN_BY_KECAMATAN } from '@/lib/public-portal/regions';
import { formatRupiah, parseRupiah, terbilang } from '@/lib/public-portal/currency';
import { formatIntakeError } from '@/lib/public-portal/errors';

const STEPS = [
  'Data pemohon',
  'Domisili & kondisi',
  'Kebutuhan bantuan',
  'Dokumen',
  'Konfirmasi',
];

const PROGRAMS = [
  'Tangerang Cerdas',
  'Tangerang Sehat',
  'Tangerang Makmur',
  'Tangerang Peduli',
  'Tangerang Taqwa',
];

const getSubPrograms = (program: string) =>
  program.includes('Cerdas')
    ? [
        'Biaya SPP Sekolah',
        'SPP Kuliah',
        'Tebus Ijazah',
        'Seragam/Buku',
        'Bantuan Pendidikan Dasar & Menengah (SD/SMP/SMA)',
        'Bantuan Pendidikan S1',
      ]
    : program.includes('Sehat')
    ? [
        'Biaya pengobatan',
        'Alat kesehatan',
        'Bantuan Biaya Pengobatan / RS',
        'Bantuan Tunggakan BPJS Kesehatan',
      ]
    : program.includes('Makmur')
    ? [
        'Modal usaha',
        'Peralatan usaha',
        'Bantuan Modal Usaha (Bebas Riba)',
      ]
    : program.includes('Peduli')
    ? [
        'Bantuan kebutuhan dasar',
        'Kebencanaan',
        'Bantuan Biaya Hidup',
        'Bantuan Bedah Rumah',
        'Bantuan Kemanusiaan',
        'Bantuan Hutang Piutang (Kontrakan & PDAM)',
      ]
    : ['Dakwah', 'Kegiatan keagamaan', 'Bantuan Sarana Musholla/Masjid'];

const getProgramRequirementGuide = (program: string) => {
  if (program.includes('Sehat')) {
    return {
      pic: 'AZHARI',
      serviceName: 'Bantuan Kesehatan',
      notes:
        'Sertakan: Resume Medis dokter / Faskes, Rincian Biaya Pengobatan/Operasi, Fotocopy BPJS Kesehatan, atau Rincian Tunggakan BPJS & Price List Alat Medis pada Dokumen Pendukung.',
    };
  }
  if (program.includes('Cerdas')) {
    return {
      pic: 'AIDA',
      serviceName: 'Bantuan Pendidikan (SD/SMP/SMA, Tebus Ijazah, S1)',
      notes:
        'Sertakan: Fc Kartu Pelajar/KTM, Surat Keterangan Aktif Sekolah/Kampus, Surat Keterangan Lulus (khusus Tebus Ijazah), serta Rincian Tunggakan dari Sekolah/Kampus (berkop, diketik, berstempel resmi, dan ttd pejabat) pada Dokumen Pendukung.',
    };
  }
  if (program.includes('Makmur')) {
    return {
      pic: 'HAIDAR',
      serviceName: 'Bantuan Modal Usaha (Bebas Riba)',
      notes:
        'Sertakan: Surat Izin Usaha Kelurahan (SKU), Foto Dokumentasi Bukti Usaha, Rincian Rencana Modal, Laporan Harian 1 Bulan, serta Surat Pernyataan Bebas Hutang Riba/Bank Keliling pada Dokumen Pendukung.',
    };
  }
  if (program.includes('Peduli')) {
    return {
      pic: 'WELLY',
      serviceName: 'Bantuan Biaya Hidup / Bedah Rumah / Kemanusiaan / Hutang Piutang',
      notes:
        'Biaya Hidup: No rekening pemohon. Bedah Rumah: Rekomendasi Dinas Perkim, bukti kepemilikan/sertifikat, PBB, foto kondisi rumah, dan RAB. Hutang Piutang: Kontrakan/PDAM bermaterai Rp 10.000 dengan saksi RT (stempel basah) dan Tokoh Ulama.',
    };
  }
  return {
    pic: 'TIM BAZNAS',
    serviceName: 'Bantuan Dakwah & Syiar Islam',
    notes:
      'Sertakan surat rekomendasi DKM masjid / lembaga keagamaan dan proposal rincian kegiatan dakwah pada Dokumen Pendukung.',
  };
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];

type ApplicantType = 'Perorangan' | 'Lembaga';
type DocumentKey =
  | 'ktp'
  | 'kk'
  | 'rekomendasi'
  | 'keterangan_kelurahan'
  | 'surat_permohonan'
  | 'foto_depan'
  | 'foto_dalam'
  | 'foto_kamar_mandi'
  | 'bukti_rekening'
  | 'dokumen_pendukung'
  | 'dokumen_pendukung_2'
  | 'dokumen_pendukung_3';

type FormValues = {
  applicantType: ApplicantType;
  name: string;
  nik: string;
  kkNumber: string;
  phone: string;
  organizationName: string;
  picName: string;
  picNik: string;
  picPhone: string;
  address: string;
  rt: string;
  rw: string;
  rtRw: string;
  kelurahan: string;
  kecamatan: string;
  monthlyIncome: string;
  familyDependents: string;
  program: string;
  requestTitle: string;
  proposedAmount: string;
  notes: string;
  agreed: boolean;
  pernahMengajukan: string;
  bulanPengajuan: string;
  tahunPengajuan: string;
  desil: string;
  subProgram: string;
  beneficiaryName: string;
  beneficiaryPhone: string;
  kondisi: string;
  kepemilikanRumah: string;
  dayaListrik: string;
  jenisPenerimaRekening: string;
  bank: string;
  nomorRekening: string;
  namaPemilikRekening: string;
};

const initialValues: FormValues = {
  applicantType: 'Perorangan',
  name: '',
  nik: '',
  kkNumber: '',
  phone: '',
  organizationName: '',
  picName: '',
  picNik: '',
  picPhone: '',
  address: '',
  rt: '',
  rw: '',
  rtRw: '',
  kelurahan: '',
  kecamatan: 'Tangerang',
  monthlyIncome: '',
  familyDependents: '1',
  program: PROGRAMS[0]!,
  requestTitle: '',
  proposedAmount: '',
  notes: '',
  agreed: false,
  pernahMengajukan: '',
  bulanPengajuan: 'Januari',
  tahunPengajuan: String(new Date().getFullYear()),
  desil: '',
  subProgram: '',
  beneficiaryName: '',
  beneficiaryPhone: '',
  kondisi: '',
  kepemilikanRumah: '',
  dayaListrik: '',
  jenisPenerimaRekening: '',
  bank: '',
  nomorRekening: '',
  namaPemilikRekening: '',
};

const initialFiles: Record<DocumentKey, File | null> = {
  ktp: null,
  kk: null,
  rekomendasi: null,
  keterangan_kelurahan: null,
  surat_permohonan: null,
  foto_depan: null,
  foto_dalam: null,
  foto_kamar_mandi: null,
  bukti_rekening: null,
  dokumen_pendukung: null,
  dokumen_pendukung_2: null,
  dokumen_pendukung_3: null,
};

function Input({
  label,
  value,
  onChange,
  required,
  type = 'text',
  hint,
  placeholder,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
  hint?: string;
  placeholder?: string;
  maxLength?: number;
}) {
  return (
    <label className="block text-xs font-bold text-slate-700">
      <span>{label}</span>
      {required && <span className="ml-1 text-rose-600">*</span>}
      <input
        type={type}
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-3 focus:ring-emerald-100"
      />
      {hint && <span className="mt-1 block text-[11px] font-normal text-slate-500">{hint}</span>}
    </label>
  );
}

function SearchableSelect({
  label,
  value,
  onChange,
  options,
  placeholder = 'Pilih...',
  required = false,
  disabled = false,
  ariaLabel,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly string[] | string[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.toLowerCase().includes(q));
  }, [options, search]);

  return (
    <div ref={wrapperRef} className="relative block text-xs font-bold text-slate-700">
      <span className="block mb-1.5">
        {label}
        {required && <span className="text-rose-600 ml-1">*</span>}
      </span>
      <button
        type="button"
        disabled={disabled}
        aria-label="Pilih opsi"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (!disabled) {
            setOpen((prev) => !prev);
            setSearch('');
          }
        }}
        className={`flex h-11 w-full items-center justify-between rounded-xl border bg-white px-3.5 text-sm font-medium transition cursor-pointer text-left ${
          open ? 'border-emerald-600 ring-2 ring-emerald-100' : 'border-slate-300'
        } ${disabled ? 'opacity-50 cursor-not-allowed bg-slate-50' : 'hover:border-slate-400'}`}
      >
        <span className={value ? 'text-slate-900 font-semibold' : 'text-slate-400'}>
          {value || 'Pilih...'}
        </span>
        <ChevronDown className="size-4 text-slate-400 shrink-0" />
      </button>

      {/* Hidden native select for form testing & accessibility */}
      <select
        tabIndex={-1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="sr-only"
        aria-label={ariaLabel || label}
      >
        <option value="">Pilih</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 max-h-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="sticky top-0 border-b border-slate-100 bg-slate-50 p-2">
            <div className="relative flex items-center">
              <Search className="absolute left-2.5 size-3.5 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Cari ${label.toLowerCase()}...`}
                className="h-8 w-full rounded-lg border border-slate-300 bg-white pl-8 pr-2 text-xs font-medium outline-none focus:border-emerald-600"
              />
            </div>
          </div>
          <ul role="listbox" className="max-h-48 overflow-y-auto p-1 text-xs">
            {filtered.length === 0 ? (
              <li className="p-3 text-center text-slate-400 italic">Tidak ditemukan</li>
            ) : (
              filtered.map((item) => (
                <li
                  key={item}
                  role="option"
                  aria-selected={item === value}
                  onClick={() => {
                    onChange(item);
                    setOpen(false);
                  }}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 cursor-pointer transition ${
                    item === value
                      ? 'bg-emerald-50 text-emerald-900 font-bold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{item}</span>
                  {item === value && <Check className="size-3.5 text-emerald-600" />}
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export function PublicApplicationForm() {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState(initialValues);
  const [files, setFiles] = useState(initialFiles);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [fileNumber, setFileNumber] = useState('');
  const [showDesilHelp, setShowDesilHelp] = useState(false);
  const [programs, setPrograms] = useState(PROGRAMS);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrNotice, setOcrNotice] = useState('');
  const submittingRef = useRef(false);

  const handleOcrFile = async (file: File) => {
    setOcrLoading(true);
    setOcrNotice('');
    try {
      const formData = new FormData();
      formData.append('document', file);
      const res = await api.parseDocumentOcr(formData);
      if (res.data) {
        if (res.data.name) setValue('name', res.data.name);
        if (res.data.nik) setValue('nik', res.data.nik);
        if (res.data.kk_number) setValue('kkNumber', res.data.kk_number);
        if (res.data.phone) setValue('phone', res.data.phone);
        if (res.data.address) setValue('address', res.data.address);
        setOcrNotice('✨ Berhasil! Data KTP berhasil diekstrak otomatis oleh AI.');
      }
    } catch {
      setOcrNotice('Gagal memindai dokumen secara otomatis. Silakan isi form secara manual.');
    } finally {
      setOcrLoading(false);
    }
  };

  useEffect(() => {
    api
      .getPublicMasterData('program')
      .then((result) => {
        const options = result.data?.map((item) => item.label).filter(Boolean) ?? [];
        if (options.length) setPrograms(options);
      })
      .catch(() => undefined);
  }, []);

  const setValue = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const validate = () => {
    if (step === 0) {
      if (!values.name.trim())
        return 'Nama lengkap wajib diisi.';
      if (!/^\d{16}$/.test(values.nik))
        return 'NIK harus terdiri dari 16 digit angka.';
      if (!/^\d{16}$/.test(values.kkNumber))
        return 'Nomor Kartu Keluarga harus terdiri dari 16 digit angka.';
      if (values.phone.replace(/\D/g, '').length < 10) return 'Nomor WhatsApp belum valid.';
      if (!values.pernahMengajukan) return 'Pilih apakah pernah mengajukan sebelumnya.';
      if (values.pernahMengajukan === 'Ya' && !/^20\d{2}$/.test(values.tahunPengajuan)) return 'Masukkan tahun pengajuan yang valid.';
      if (!/^\d+$/.test(values.desil) || Number(values.desil) < 1 || Number(values.desil) > 10) return 'Desil harus bernilai 1 sampai 10.';
    }
    if (step === 1 && (!values.address.trim() || values.monthlyIncome === '' || values.familyDependents === '' || !values.kepemilikanRumah || !values.dayaListrik)) return 'Lengkapi alamat, penghasilan, tanggungan, status rumah, dan daya listrik.';
    if (step === 1 && (!values.kelurahan || !KELURAHAN_BY_KECAMATAN[values.kecamatan]?.includes(values.kelurahan))) return 'Pilih kelurahan yang sesuai dengan kecamatan.';
    if (step === 2 && (!values.requestTitle.trim() || !values.beneficiaryName.trim() || !values.subProgram || !getSubPrograms(values.program).includes(values.subProgram))) return 'Lengkapi nama penerima, sub-program yang sesuai program, dan uraian kebutuhan.';
    if (step === 2 && [values.monthlyIncome, values.proposedAmount].some((amount) => amount && (!/^\d+$/.test(amount) || Number(amount) < 0))) return 'Nominal harus berupa angka rupiah yang valid.';
    if (step === 3 && (!values.jenisPenerimaRekening || !values.bank.trim() || !values.nomorRekening.trim() || !values.namaPemilikRekening.trim())) return 'Lengkapi jenis penerima, bank, nomor rekening, dan nama pemilik rekening.';
    if (step === 3 && ['ktp', 'kk', 'rekomendasi', 'keterangan_kelurahan', 'surat_permohonan', 'foto_depan', 'foto_dalam', 'foto_kamar_mandi', 'bukti_rekening'].some((key) => !files[key as DocumentKey])) return 'Unggah seluruh dokumen wajib sebelum melanjutkan.';
    if (step === 4 && !values.agreed)
      return 'Centang pernyataan kebenaran data sebelum mengirim pengajuan.';
    return '';
  };

  const next = () => {
    const message = validate();
    if (message) {
      setError(message);
      return;
    }
    setError('');
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  };

  const selectFile = (key: DocumentKey, file?: File | null) => {
    if (!file) {
      setFiles((current) => ({ ...current, [key]: null }));
      return;
    }
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError(`Berkas ${file.name} harus berupa JPG, PNG, atau PDF.`);
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError(`Berkas ${file.name} melebihi batas 5 MB.`);
      return;
    }
    setError('');
    setFiles((current) => ({ ...current, [key]: file }));
  };

  const downloadDraftLetter = async () => {
    if (!values.name.trim() || !values.address.trim() || !values.requestTitle.trim()) {
      setError('Lengkapi nama pemohon, alamat, dan uraian kebutuhan untuk mengunduh draf surat.');
      return;
    }
    setError('');
    setDownloading(true);
    try {
      const blob = await api.downloadSuratPermohonan({
        applicant_status: values.applicantType,
        name: values.name,
        nik: values.nik,
        phone: values.phone,
        address: values.address,
        request_title: values.requestTitle,
        proposed_amount: values.proposedAmount || '0',
        program: values.program,
        notes: values.kondisi || values.notes,
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `Surat-Permohonan-${values.name.replace(/\s+/g, '_') || 'Mustahik'}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Surat permohonan gagal diunduh.'
      );
    } finally {
      setDownloading(false);
    }
  };

  const submit = async () => {
    if (submittingRef.current) return;
    const message = validate();
    if (message) return setError(message);
    submittingRef.current = true;
    setSubmitting(true);
    setError('');
    const payload = new FormData();
    payload.set('applicant_status', values.applicantType);
    payload.set('applicant_type', 'Individu');
    if (values.applicantType === 'Perorangan') {
      payload.set('applicant_name', values.name);
      payload.set('applicant_phone', values.phone);
    }
    payload.set(
      'name',
      values.applicantType === 'Perorangan'
        ? values.name
        : values.organizationName
    );
    payload.set(
      'nik',
      values.applicantType === 'Perorangan' ? values.nik : values.picNik
    );
    payload.set(
      'phone',
      values.applicantType === 'Perorangan' ? values.phone : values.picPhone
    );
    if (values.applicantType === 'Perorangan') {
      payload.set('kk_number', values.kkNumber);
    } else {
      payload.set('pic_name', values.picName);
      payload.set('pic_phone', values.picPhone);
      payload.set('beneficiary_name', values.organizationName);
    }
    payload.set('address', values.address);
    const combinedRtRw = [values.rt, values.rw].filter(Boolean).join('/');
    payload.set('rt_rw', combinedRtRw || values.rtRw);
    payload.set('kelurahan', values.kelurahan);
    payload.set('kecamatan', values.kecamatan);
    payload.set('family_members_count', values.familyDependents || '1');
    payload.set('monthly_income', values.monthlyIncome || '0');
    payload.set('proposed_amount', values.proposedAmount || '0');
    payload.set('program', values.program);
    payload.set('assistance_type', values.requestTitle);
    payload.set('desil', values.desil);
    payload.set('previously_applied', values.pernahMengajukan);
    if (values.pernahMengajukan === 'Ya') {
      payload.set('previous_application_year', values.tahunPengajuan);
    }
    if (values.beneficiaryName) {
      payload.set('beneficiary_name', values.beneficiaryName);
    }
    if (values.beneficiaryPhone) {
      payload.set('beneficiary_phone', values.beneficiaryPhone);
    }
    payload.set('sub_program', values.subProgram);
    payload.set('household_condition', values.kondisi);
    payload.set('economic_condition_description', values.kondisi);
    payload.set('income_notes', 'Akumulasi pendapatan bulanan keluarga');
    payload.set('debt_or_need_amount', values.proposedAmount || '0');
    payload.set('house_ownership', values.kepemilikanRumah);
    payload.set('electricity_capacity', values.dayaListrik);
    const powerEnum: Record<string, string> = { '450 VA': '450', '900 VA': '900', '1300 VA': '1300', '>1300 VA': 'lainnya' };
    payload.set('electricity_power', powerEnum[values.dayaListrik] || values.dayaListrik);
    payload.set('account_recipient_type', values.jenisPenerimaRekening);
    payload.set('bank_recipient_type', values.jenisPenerimaRekening);
    payload.set('bank_name', values.bank);
    payload.set('account_number', values.nomorRekening);
    payload.set('bank_account', values.nomorRekening);
    payload.set('account_holder', values.namaPemilikRekening);
    payload.set('bank_account_name', values.namaPemilikRekening);
    payload.set('monthly_expense', values.proposedAmount || '0');
    payload.set('notes', [values.notes, values.kondisi].filter(Boolean).join('\n'));
    const intakeDocumentFields: Record<DocumentKey, string> = {
      ktp: 'ktp',
      kk: 'kk',
      rekomendasi: 'rekomendasi_upz',
      keterangan_kelurahan: 'surat_kelurahan',
      surat_permohonan: 'surat_permohonan',
      foto_depan: 'foto_rumah_depan',
      foto_dalam: 'foto_rumah_dalam',
      foto_kamar_mandi: 'foto_rumah_kamar_mandi',
      bukti_rekening: 'rekening_penerima_file',
      dokumen_pendukung: 'dokumen_pendukung',
      dokumen_pendukung_2: 'dokumen_pendukung_2',
      dokumen_pendukung_3: 'dokumen_pendukung_3',
    };
    (Object.keys(files) as DocumentKey[]).forEach((key) => {
      if (files[key]) payload.set(intakeDocumentFields[key], files[key]!);
    });
    try {
      const result = await api.submitPublicApplication(payload);
      const registrationCode = result.data?.registration_code || result.data?.kode_registrasi || result.data?.file_no;
      if (!registrationCode)
        throw new Error('Nomor berkas tidak diterima dari server.');
      setFileNumber(registrationCode);
    } catch (caught) {
      const fieldErrors = caught instanceof ApiError ? caught.field_errors : undefined;
      setError(caught instanceof ApiError ? formatIntakeError(caught.message, fieldErrors) : 'Pengajuan belum terkirim. Periksa koneksi lalu coba lagi.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (fileNumber) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-emerald-100 bg-white p-8 text-center shadow-xl">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-100 text-emerald-800">
          <ClipboardCheck className="size-8" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-emerald-800">
          Pendaftaran Berhasil Terkirim
        </p>
        <h1 className="mt-1 text-2xl font-black text-slate-900">
          Permohonan Bantuan BAZNAS Kota Tangerang
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Simpan nomor berkas ini untuk pengecekan status permohonan Anda:
        </p>
        <div className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3">
          <span className="font-mono text-xl font-black tracking-wider text-emerald-950">
            {fileNumber}
          </span>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Petugas BAZNAS Kota Tangerang akan melakukan verifikasi administrasi dan survei lapangan.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={`/cek-pengajuan?kode=${encodeURIComponent(fileNumber)}`}
            className="rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition"
          >
            Cek status pengajuan
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-slate-300 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
          >
            Kembali ke beranda
          </Link>
        </div>
      </section>
    );
  }

  const uploadSlot = (key: DocumentKey, label: string, required = false) => {
    const isUploaded = Boolean(files[key]);
    return (
      <label
        key={key}
        className={`flex cursor-pointer flex-col rounded-xl border-2 p-4 text-xs font-bold transition ${
          isUploaded
            ? 'border-emerald-500 bg-emerald-50/80 border-solid shadow-xs'
            : 'border-dashed border-slate-300 bg-slate-50/70 text-slate-800 hover:border-emerald-400 hover:bg-white'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <FileUp className={`size-4 shrink-0 ${isUploaded ? 'text-emerald-700' : 'text-slate-400'}`} />
            <span className="text-slate-900">{label}</span>
            {required && <span className="text-rose-600">*</span>}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-black shrink-0 ${
              isUploaded
                ? 'bg-emerald-700 text-white shadow-2xs'
                : 'bg-slate-200 text-slate-600'
            }`}
          >
            {isUploaded ? '✓ SUDAH DIUNGGAH' : 'BELUM DIUNGGAH'}
          </span>
        </div>

        <input
          aria-label={label}
          className="mt-3 block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-100 file:text-emerald-800 hover:file:bg-emerald-200 cursor-pointer"
          type="file"
          accept="image/jpeg,image/png,application/pdf"
          onChange={(event) => selectFile(key, event.target.files?.[0])}
        />

        {isUploaded && files[key] ? (
          <div className="mt-2.5 flex items-center justify-between rounded-lg bg-white/95 p-2 border border-emerald-200 text-[11px] font-medium text-emerald-900">
            <span className="truncate max-w-[170px] sm:max-w-[210px]">
              📎 <strong>{files[key]!.name}</strong>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] text-emerald-700 font-bold">
                {(files[key]!.size / 1024).toFixed(0)} KB
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  selectFile(key, null);
                }}
                className="text-[10px] font-bold text-rose-600 hover:text-rose-800 underline cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        ) : (
          <span className="mt-2 block text-[11px] font-normal text-slate-500">
            Format: JPG, PNG, atau PDF · maks. 5 MB
          </span>
        )}
      </label>
    );
  };

  const field = (
    label: string,
    value: string,
    key: keyof FormValues,
    required = false,
    type = 'text',
    hint?: string,
    placeholder?: string,
    maxLength?: number
  ) => (
    <div key={key}>
      <Input
        label={label}
        value={key === 'monthlyIncome' || key === 'proposedAmount' ? formatRupiah(value) : value}
        required={required}
        placeholder={placeholder}
        maxLength={maxLength}
        type={key === 'monthlyIncome' || key === 'proposedAmount' ? 'text' : type}
        hint={hint}
        onChange={(nextValue) => {
          let cleaned = nextValue;
          if (key === 'nik' || key === 'kkNumber' || key === 'picNik') {
            cleaned = nextValue.replace(/\D/g, '').slice(0, 16);
          } else if (key === 'rt' || key === 'rw') {
            cleaned = nextValue.replace(/\D/g, '').slice(0, 3);
          }
          setValue(
            key,
            (key === 'monthlyIncome' || key === 'proposedAmount'
              ? parseRupiah(cleaned)
              : cleaned) as never
          );
        }}
      />
      {(key === 'monthlyIncome' || key === 'proposedAmount') && value ? (
        <div className="mt-1.5 rounded-lg border border-emerald-200 bg-emerald-50/90 px-3 py-1.5 text-xs font-bold text-emerald-950 shadow-2xs">
          Terbilang: {terbilang(Number(value))}
        </div>
      ) : null}
    </div>
  );

  return (
    <section className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5">
      {/* Official Form Header */}
      <header className="bg-emerald-900 px-6 py-6 text-white border-b border-emerald-800">
        <div className="flex items-center justify-between gap-2 text-emerald-200">
          <div className="flex items-center gap-2">
            <HeartHandshake className="size-4 text-amber-300" />
            <span className="text-xs font-bold uppercase tracking-wider">
              BAZNAS Kota Tangerang
            </span>
          </div>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-800 text-emerald-100">
            Langkah {step + 1} dari {STEPS.length}
          </span>
        </div>

        <h1 className="mt-3 text-xl sm:text-2xl font-black text-white">
          Pendaftaran Permohonan Bantuan Mustahik
        </h1>
        <p className="mt-2 text-xs font-bold text-amber-200">Status Pemohon: INDIVIDU</p>

        {/* Stepper progress */}
        <ol className="mt-5 grid grid-cols-5 gap-2 border-t border-emerald-700 pt-4">
          {STEPS.map((title, index) => {
            const isActive = index === step;
            const isCompleted = index < step;
            return (
              <li
                key={title}
                className={`flex items-center gap-1.5 text-[11px] font-bold ${
                  isActive
                    ? 'text-amber-300'
                    : isCompleted
                    ? 'text-emerald-100'
                    : 'text-emerald-300'
                }`}
              >
                <span
                  className={`size-5 rounded-full flex items-center justify-center text-[10px] shrink-0 font-extrabold ${
                    isActive
                      ? 'bg-amber-400 text-emerald-950 ring-2 ring-amber-300'
                      : isCompleted
                      ? 'bg-emerald-500 text-white'
                      : 'bg-emerald-800 text-emerald-200'
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="size-4" aria-label="Selesai" /> : index + 1}
                </span>
                <span className="hidden sm:inline truncate">{title}</span>
              </li>
            );
          })}
        </ol>
      </header>

      <div className="p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-lg font-black text-slate-900">{STEPS[step]}</h2>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            Status Pemohon: INDIVIDU
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-bold text-rose-800 flex items-start gap-2"
          >
            <Info className="size-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          {step === 0 && (
            <>
              <div className="sm:col-span-2 rounded-2xl border border-purple-200 bg-gradient-to-r from-purple-50/90 to-indigo-50/80 p-4 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-purple-900 font-black text-xs">
                    <Sparkles className="size-4 text-purple-700 shrink-0" />
                    <span>Pindai KTP / Dokumen dengan AI (Isi Formulir Otomatis Cepat)</span>
                  </div>
                  <label className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-purple-800 transition cursor-pointer shadow-xs shrink-0">
                    <Sparkles className="size-3.5 text-purple-200" />
                    <span>{ocrLoading ? 'Memindai KTP...' : 'Unggah Foto KTP'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,application/pdf"
                      className="hidden"
                      disabled={ocrLoading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleOcrFile(file);
                      }}
                    />
                  </label>
                </div>
                {ocrNotice && (
                  <p className="text-[11px] font-bold text-purple-950 bg-white/80 border border-purple-200 px-3 py-1.5 rounded-lg animate-in fade-in">
                    {ocrNotice}
                  </p>
                )}
              </div>

              <p className="sm:col-span-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">Form ini khusus untuk pemohon individu.</p>

              {values.applicantType === 'Perorangan' ? (
                <>
                  {field('Nama lengkap', values.name, 'name', true)}
                  {field(
                    'NIK',
                    values.nik,
                    'nik',
                    true,
                    'text',
                    '16 digit sesuai KTP',
                    '3671xxxxxxxxxxxx',
                    16
                  )}
                  {field(
                    'Nomor Kartu Keluarga',
                    values.kkNumber,
                    'kkNumber',
                    true,
                    'text',
                    '16 digit sesuai KK',
                    '3671xxxxxxxxxxxx',
                    16
                  )}
                  {field(
                    'Nomor WhatsApp',
                    values.phone,
                    'phone',
                    true,
                    'text',
                    'Gunakan kode negara dan nomor telepon, contoh: 62081234567890',
                    '62081234567890'
                  )}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Pernah mengajukan bantuan ke BAZNAS sebelumnya? <span className="text-rose-600">*</span>
                    </label>
                    <select
                      aria-label="Pernah mengajukan sebelumnya?"
                      className="mt-1 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium"
                      value={values.pernahMengajukan}
                      onChange={(e) => setValue('pernahMengajukan', e.target.value)}
                    >
                      <option value="">Pilih</option>
                      <option value="Ya">Ya</option>
                      <option value="Tidak">Tidak</option>
                    </select>
                  </div>

                  {values.pernahMengajukan === 'Ya' && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-3 sm:col-span-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
                        Waktu Pengajuan Sebelumnya
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Bulan Pengajuan
                          </label>
                          <select
                            value={values.bulanPengajuan}
                            onChange={(e) => setValue('bulanPengajuan', e.target.value)}
                            className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium"
                          >
                            {['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'].map((m) => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Tahun Pengajuan (2015 s.d. Sekarang)
                          </label>
                          <select
                            value={values.tahunPengajuan}
                            onChange={(e) => setValue('tahunPengajuan', e.target.value)}
                            className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium"
                          >
                            {Array.from({ length: new Date().getFullYear() - 2015 + 1 }, (_, i) => 2015 + i).reverse().map((y) => (
                              <option key={y} value={String(y)}>{y}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    {field('Desil (1–10)', values.desil, 'desil', true, 'number', 'Peringkat desil ekonomi 1-10')}
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <a
                        href="https://cekbansos.kemensos.go.id/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 hover:text-emerald-950 underline"
                      >
                        <span>Cek Desil Resmi (Kemensos)</span>
                        <ExternalLink className="size-3" />
                      </a>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        className="text-[11px] font-bold text-slate-600 underline hover:text-slate-900 cursor-pointer"
                        onClick={() => setShowDesilHelp(true)}
                      >
                        Apa itu Desil &amp; Tata Cara
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {field('Nama lembaga', values.organizationName, 'organizationName', true)}
                  {field('Nama penanggung jawab', values.picName, 'picName', true)}
                  {field(
                    'NIK penanggung jawab',
                    values.picNik,
                    'picNik',
                    true,
                    'text',
                    '16 digit angka sesuai KTP',
                    '3671xxxxxxxxxxxx',
                    16
                  )}
                  {field(
                    'Nomor WhatsApp penanggung jawab',
                    values.picPhone,
                    'picPhone',
                    true,
                    'text',
                    'Gunakan kode negara dan nomor telepon, contoh: 62081234567890',
                    '62081234567890'
                  )}
                </>
              )}
            </>
          )}

          {step === 1 && (
            <>
              <label className="sm:col-span-2 block text-xs font-bold text-slate-700">
                <span>
                  {values.applicantType === 'Lembaga'
                    ? 'Alamat Sekretariat / Kantor Lembaga'
                    : 'Alamat domisili'}
                </span>
                <span className="text-rose-600 ml-1">*</span>
                <textarea
                  value={values.address}
                  onChange={(event) => setValue('address', event.target.value)}
                  rows={3}
                  placeholder="Nama jalan, nomor rumah, patokan tempat tinggal"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-sm outline-none transition focus:border-emerald-600 focus:ring-3 focus:ring-emerald-100"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                {field('RT', values.rt, 'rt', false, 'text', 'Maks. 3 digit', '003', 3)}
                {field('RW', values.rw, 'rw', false, 'text', 'Maks. 3 digit', '005', 3)}
              </div>

              <SearchableSelect
                label="Kecamatan"
                value={values.kecamatan}
                onChange={(kec) => {
                  setValues((current) => ({
                    ...current,
                    kecamatan: kec,
                    kelurahan: '',
                  }));
                }}
                options={KECAMATAN}
                required
                placeholder="Pilih atau cari kecamatan"
                ariaLabel="Kecamatan"
              />

              <SearchableSelect
                label="Kelurahan"
                value={values.kelurahan}
                onChange={(kel) => setValue('kelurahan', kel)}
                options={KELURAHAN_BY_KECAMATAN[values.kecamatan] || []}
                required
                placeholder="Pilih atau cari kelurahan"
                ariaLabel="Kelurahan"
              />

              {values.applicantType === 'Perorangan' && (
                <>
                  {field(
                    'Jumlah tanggungan',
                    values.familyDependents,
                    'familyDependents',
                    false,
                    'number'
                  )}
                  {field(
                    'Penghasilan bulanan (Rp)',
                    values.monthlyIncome,
                    'monthlyIncome',
                    true,
                    'number',
                    'Akumulasikan gaji, pemberian anak, dan sumber pendapatan lain.'
                  )}
                  <label className="block text-xs font-bold text-slate-700">
                    Kepemilikan rumah <span className="text-rose-600">*</span>
                    <select
                      aria-label="Kepemilikan rumah"
                      value={values.kepemilikanRumah}
                      onChange={(e) => setValue('kepemilikanRumah', e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium"
                    >
                      <option value="">Pilih</option>
                      {['Kontrak', 'Menumpang rumah keluarga', 'Rumah sendiri', 'Menumpang pada orang lain', 'Lainnya'].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-bold text-slate-700">
                    Daya listrik <span className="text-rose-600">*</span>
                    <select
                      aria-label="Daya listrik"
                      value={values.dayaListrik}
                      onChange={(e) => setValue('dayaListrik', e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium"
                    >
                      <option value="">Pilih</option>
                      {['450 VA', '900 VA', '1300 VA', '>1300 VA'].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                </>
              )}
            </>
          )}

          {step === 2 && (
            <>
              {field('Nama penerima manfaat', values.beneficiaryName, 'beneficiaryName', true)}
              {field('Nomor HP penerima (opsional)', values.beneficiaryPhone, 'beneficiaryPhone')}
              <label className="block text-xs font-bold text-slate-700">
                <span>Program bantuan</span>
                <select
                  aria-label="Program bantuan"
                  value={values.program}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      program: event.target.value,
                      subProgram: '',
                    }))
                  }
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium outline-none transition focus:border-emerald-600 focus:ring-3 focus:ring-emerald-100"
                >
                  {programs.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              {field(
                'Usulan anggaran',
                values.proposedAmount,
                'proposedAmount',
                false,
                'text',
                'Masukkan perkiraan anggaran yang dibutuhkan.'
              )}
              <label className="sm:col-span-2 block text-xs font-bold text-slate-700">
                <span>Uraian kebutuhan</span>
                <span className="text-rose-600 ml-1">*</span>
                <textarea
                  aria-label="Uraian kebutuhan"
                  value={values.requestTitle}
                  onChange={(event) => setValue('requestTitle', event.target.value)}
                  rows={3}
                  placeholder="Jelaskan kebutuhan bantuan yang dimohonkan secara ringkas"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-sm outline-none transition focus:border-emerald-600 focus:ring-3 focus:ring-emerald-100"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700">
                <span>Sub-program bantuan</span>
                <span className="text-rose-600 ml-1">*</span>
                <select
                  aria-label="Sub-program bantuan"
                  value={values.subProgram}
                  onChange={(event) => setValue('subProgram', event.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium outline-none transition focus:border-emerald-600 focus:ring-3 focus:ring-emerald-100"
                >
                  <option value="">Pilih sub-program</option>
                  {getSubPrograms(values.program).map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label className="sm:col-span-2 block text-xs font-bold text-slate-700">
                <span>Deskripsi kondisi ekonomi / alasan permohonan</span>
                <textarea
                  aria-label="Deskripsi kondisi ekonomi / alasan permohonan"
                  value={values.kondisi}
                  onChange={(event) => setValue('kondisi', event.target.value)}
                  rows={3}
                  placeholder="Ceritakan kondisi riil keluarga dan alasan memerlukan bantuan BAZNAS"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-sm outline-none transition focus:border-emerald-600 focus:ring-3 focus:ring-emerald-100"
                />
              </label>

              <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                <p className="text-xs font-bold text-slate-700">
                  Surat Permohonan Bertanda Tangan (Format Standar BAZNAS)
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Unduh formulir resmi yang sudah terisi otomatis dari data di atas, cetak dan tanda tangani, lalu unggah pada langkah berikutnya.
                </p>
                <button
                  type="button"
                  disabled={downloading}
                  onClick={downloadDraftLetter}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50 transition cursor-pointer disabled:opacity-50"
                >
                  <FileText className="size-4" />
                  {downloading ? 'Menyiapkan surat…' : 'Unduh Surat Permohonan'}
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2 flex items-center justify-between border-b border-slate-200 pb-2">
                <h3 className="font-bold text-sm text-slate-900">Kelengkapan Berkas Persyaratan</h3>
                <span className="text-[11px] text-slate-500 font-medium">Lengkapi seluruh dokumen wajib</span>
              </div>

              {/* Box Panduan Standar Layanan BAZNAS Kota Tangerang */}
              {(() => {
                const guide = getProgramRequirementGuide(values.program);
                return (
                  <div className="sm:col-span-2 rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 p-4 space-y-1.5 text-xs text-slate-800">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-emerald-950">
                        <Sparkles className="size-4 text-emerald-700" />
                        <span>Panduan Dokumen BAZNAS Kota Tangerang: {guide.serviceName}</span>
                      </div>
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-200 text-emerald-900">
                        PIC: {guide.pic}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-700 leading-relaxed font-medium">
                      {guide.notes}
                    </p>
                    <p className="text-[10px] text-emerald-900 font-semibold pt-1 border-t border-emerald-200/60">
                      * Pastikan KTP &amp; KK pemohon berdomisili di Kota Tangerang dan Surat Keterangan Kelurahan dalam kondisi asli.
                    </p>
                  </div>
                );
              })()}

              {uploadSlot('ktp', 'Unggah KTP', true)}
              {uploadSlot('kk', 'Unggah Kartu Keluarga', true)}
              {uploadSlot(
                'rekomendasi',
                values.applicantType === 'Lembaga'
                  ? 'Surat rekomendasi lembaga'
                  : 'Surat rekomendasi UPZ kecamatan atau masjid',
                true
              )}
              {uploadSlot(
                'keterangan_kelurahan',
                'Surat keterangan kelurahan',
                true
              )}
              {uploadSlot(
                'surat_permohonan',
                'Surat Permohonan Bertanda Tangan',
                true
              )}
              {uploadSlot('foto_depan', 'Foto rumah tampak depan', true)}
              {uploadSlot('foto_dalam', 'Foto rumah bagian dalam', true)}
              {uploadSlot('foto_kamar_mandi', 'Foto kamar mandi', true)}

              <div className="sm:col-span-2 mt-2 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">Dokumen Pendukung (Hingga 3 Dokumen)</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Unggah berkas pendukung seperti rincian biaya, resume medis/SKU, atau dokumen tambahan lainnya.
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                    Maks. 3 Berkas
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {uploadSlot('dokumen_pendukung', 'Dokumen Pendukung 1')}
                  {uploadSlot('dokumen_pendukung_2', 'Dokumen Pendukung 2')}
                  {uploadSlot('dokumen_pendukung_3', 'Dokumen Pendukung 3')}
                </div>
              </div>

              <div className="sm:col-span-2 mt-2 pt-4 border-t border-slate-200">
                <h3 className="font-bold text-sm text-slate-900">Rekening Penerima Dana</h3>
                <p className="text-xs text-slate-500 mt-0.5 mb-3">
                  Penyaluran dana bantuan transfer bank resmi BAZNAS Kota Tangerang
                </p>
              </div>

              <label className="block text-xs font-bold text-slate-700">
                Jenis penerima <span className="text-rose-600">*</span>
                <select
                  aria-label="Jenis penerima rekening"
                  value={values.jenisPenerimaRekening}
                  onChange={(e) => setValue('jenisPenerimaRekening', e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium"
                >
                  <option value="">Pilih</option>
                  {['Sekolah', 'Kampus', 'Yayasan', 'Masjid', 'Panitia', 'Pribadi'].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>

              {field('Nama bank', values.bank, 'bank', true)}
              {field('Nomor rekening', values.nomorRekening, 'nomorRekening', true)}
              {field('Nama pemilik rekening', values.namaPemilikRekening, 'namaPemilikRekening', true)}
              <div className="sm:col-span-2">
                {uploadSlot('bukti_rekening', 'Bukti buku tabungan / rekening koran', true)}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/80 p-5 space-y-4">
              <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-200 pb-2">
                Ringkasan pengajuan
              </h3>
              <dl className="grid gap-3 sm:grid-cols-2 text-xs">
                <div>
                  <dt className="text-slate-500 font-medium">Jenis pemohon</dt>
                  <dd className="font-bold text-slate-800 mt-0.5">INDIVIDU</dd>
                </div>
                <div>
                  <dt className="text-slate-500 font-medium">Pemohon</dt>
                  <dd className="font-bold text-slate-800 mt-0.5">
                    {values.applicantType === 'Perorangan'
                      ? values.name
                      : values.organizationName}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 font-medium">Wilayah</dt>
                  <dd className="font-bold text-slate-800 mt-0.5">
                    {values.kecamatan} {values.kelurahan ? `· Kel. ${values.kelurahan}` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 font-medium">Program</dt>
                  <dd className="font-bold text-slate-800 mt-0.5">
                    {values.program}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 font-medium">Sub-program</dt>
                  <dd className="font-bold text-slate-800 mt-0.5">
                    {values.subProgram || '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 font-medium">Usulan anggaran</dt>
                  <dd className="font-bold text-emerald-800 mt-0.5">
                    {values.proposedAmount ? formatRupiah(values.proposedAmount) : '-'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 font-medium">Desil Kesejahteraan</dt>
                  <dd className="font-bold text-slate-800 mt-0.5">
                    Desil {values.desil}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 font-medium">Dokumen diunggah</dt>
                  <dd className="font-bold text-emerald-800 mt-0.5">
                    {Object.values(files).filter(Boolean).length} berkas siap dikirim
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>

        {step === 4 && (
          <div className="space-y-3 pt-2">
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs font-semibold text-slate-700 cursor-pointer hover:border-emerald-300">
              <input
                aria-label="Saya menyatakan data yang diisi benar"
                type="checkbox"
                checked={values.agreed}
                onChange={(event) => setValue('agreed', event.target.checked)}
                className="mt-0.5 size-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
              />
              <span>
                Saya menyatakan data yang saya isi benar dan bersedia diverifikasi oleh petugas BAZNAS Kota Tangerang.
              </span>
            </label>
            <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50/70 p-3 rounded-xl border border-emerald-100">
              <ShieldCheck className="size-4 shrink-0 text-emerald-700" />
              <span>Data Anda diproses secara aman untuk verifikasi dan penyaluran bantuan BAZNAS.</span>
            </div>
          </div>
        )}

        {/* Footer Navigation Buttons */}
        <div className="mt-8 flex justify-between border-t border-slate-100 pt-5">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => {
                setError('');
                setStep((value) => value - 1);
              }}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              <ArrowLeft className="size-4" />
              Kembali
            </button>
          ) : (
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
            >
              <ArrowLeft className="size-4" />
              Beranda
            </Link>
          )}

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={next}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 shadow-xs transition cursor-pointer"
            >
              Lanjut
              <ArrowRight className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={submit}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 shadow-xs disabled:opacity-60 transition cursor-pointer"
            >
              {submitting ? 'Mengirim…' : 'Kirim pengajuan'}
              <ArrowRight className="size-4" />
            </button>
          )}
        </div>
      </div>

      {showDesilHelp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="desil-help-title"
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto"
        >
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 sm:p-7 shadow-2xl border border-slate-100 my-8">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                  Panduan Bantuan BAZNAS Kota Tangerang
                </p>
                <h2 id="desil-help-title" className="text-lg font-black text-slate-900 mt-1">
                  Tata Cara Pengecekan Desil Kesejahteraan
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowDesilHelp(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs text-slate-700 leading-relaxed max-h-[65vh] overflow-y-auto pr-1">
              <div>
                <h3 className="font-bold text-slate-900 text-sm mb-1">Apa Itu Desil?</h3>
                <p>
                  Desil mengelompokkan rumah tangga ke dalam sepuluh tingkat kesejahteraan berdasarkan data DTKS (Data Terpadu Kesejahteraan Sosial) dan P3KE dari pemerintah:
                </p>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg bg-emerald-50 p-2.5 border border-emerald-200">
                    <strong className="block text-emerald-900 font-bold">Desil 1 – 2 (Prioritas Utama Zakat)</strong>
                    <span className="text-emerald-800">Rumah tangga sangat miskin &amp; miskin (Kategori Asnaf Fakir &amp; Miskin).</span>
                  </div>
                  <div className="rounded-lg bg-amber-50 p-2.5 border border-amber-200">
                    <strong className="block text-amber-900 font-bold">Desil 3 – 4 (Rentan Miskin)</strong>
                    <span className="text-amber-800">Hampir miskin &amp; rentan miskin yang membutuhkan intervensi darurat/kesehatan/pendidikan.</span>
                  </div>
                  <div className="sm:col-span-2 rounded-lg bg-slate-50 p-2 text-slate-600 border border-slate-200">
                    <strong>Desil 5 – 10:</strong> Kelompok masyarakat dengan tingkat kemampuan ekonomi menengah ke atas.
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-bold text-slate-900 text-sm mb-1.5">Langkah &amp; Tata Cara Pengecekan Mandiri:</h3>
                <ol className="list-decimal pl-4 space-y-2 text-xs">
                  <li>
                    <strong>Pengecekan Online Mandiri (Kemensos RI):</strong>
                    <p className="mt-0.5 text-slate-600">
                      Buka portal resmi Kementerian Sosial di <span className="font-mono text-emerald-700 font-bold">cekbansos.kemensos.go.id</span> atau unduh aplikasi <strong>Aplikasi Cek Bansos</strong> di Play Store. Masukkan data wilayah (Banten → Kota Tangerang → Kecamatan → Kelurahan) dan nama sesuai KTP.
                    </p>
                  </li>
                  <li>
                    <strong>Melalui Kantor Kelurahan / Puskesos:</strong>
                    <p className="mt-0.5 text-slate-600">
                      Kunjungi kantor kelurahan domisili Anda dan tanyakan status desil DTKS / P3KE keluarga Anda kepada petugas <strong>Puskesos (Pusat Kesejahteraan Sosial)</strong> atau Seksi Kemasyarakatan Kelurahan.
                    </p>
                  </li>
                  <li>
                    <strong>Melalui Pendamping Sosial PKH / TKSK:</strong>
                    <p className="mt-0.5 text-slate-600">
                      Jika keluarga Anda memiliki pendamping Program Keluarga Harapan (PKH) atau Tenaga Kesejahteraan Sosial Kecamatan (TKSK), tanyakan informasi kelompok desil keluarga Anda.
                    </p>
                  </li>
                  <li>
                    <strong>Belum Terdaftar / Belum Mengetahui Nilainya:</strong>
                    <p className="mt-0.5 text-slate-600">
                      Jika data belum tercatat di DTKS, Anda tetap dapat mengisi estimasi kondisi (Desil 1–4 untuk prioritas asnaf fakir/miskin). Petugas amil surveyor BAZNAS Kota Tangerang akan melakukan <strong>verifikasi faktual dan asesmen had kifayah langsung di lapangan</strong>.
                    </p>
                  </li>
                </ol>
              </div>
            </div>

            <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setShowDesilHelp(false)}
                className="rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
