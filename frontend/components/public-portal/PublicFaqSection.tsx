'use client';

import React, { useState } from 'react';
import { HelpCircle, ChevronDown } from 'lucide-react';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_LIST: FaqItem[] = [
  {
    question: 'Siapa saja yang berhak mengajukan permohonan bantuan di BAZNAS Kota Tangerang?',
    answer:
      'Setiap warga yang memiliki KTP dan Kartu Keluarga (KK) dengan domisili Kota Tangerang yang tergolong keluarga kurang mampu, dhuafa, atau rentan secara ekonomi (mustahik) dan memerlukan bantuan mendesak pada salah satu 5 Pilar BAZNAS (Pendidikan, Kesehatan, Ekonomi UMKM, Kemanusiaan, atau Dakwah). Untuk pemohon di luar domisili Kota Tangerang, permohonan dapat dialihkan ke BAZNAS Kabupaten/Kota setempat di wilayah Provinsi Banten.',
  },
  {
    question: 'Berapa biaya pengajuan dan survei bantuan BAZNAS?',
    answer:
      'Seluruh layanan BAZNAS Kota Tangerang adalah 100% BEBAS BIAYA (GRATIS). BAZNAS tidak pernah memungut biaya pendaftaran, biaya administrasi, potongan penyaluran, maupun biaya transportasi survei lapangan. Waspadai segala bentuk penipuan yang mengatasnamakan amil BAZNAS.',
  },
  {
    question: 'Apa saja berkas utama yang wajib disiapkan?',
    answer:
      'Berkas utama mencakup Dokumen Umum Wajib: (1) Fotokopi KTP dan Kartu Keluarga (KK) Domisili Kota Tangerang, (2) Surat Keterangan (ASLI) Kelurahan setempat sesuai permohonan bantuan, (3) Form Rekomendasi UPZ Kecamatan, dan (4) Form Permohonan Bantuan Mustahik dari BAZNAS Kota Tangerang. Serta dokumen pendukung khusus sesuai program yang diajukan (seperti resume medis & tunggakan BPJS, rincian tunggakan sekolah/kampus, SKU & laporan usaha bebas riba, atau surat rekomendasi Dinas Perkim untuk bedah rumah).',
  },
  {
    question: 'Apa saja 7 Layanan Bantuan resmi BAZNAS Kota Tangerang dan persyaratannya?',
    answer:
      'Berdasarkan standarisasi layanan BAZNAS Kota Tangerang, terdapat 7 program layanan utama: (1) Bantuan Kesehatan (resume medis, rincian biaya/alat, kartu & rincian tunggakan BPJS - PIC: Azhari); (2) Bantuan Pendidikan (kartu pelajar, surat aktif, surat lulus tebus ijazah, rincian tunggakan berkop/stempel sekolah/kampus, rekening sekolah - PIC: Aida); (3) Bantuan Biaya Hidup (rekening pemohon - PIC: Welly); (4) Bantuan Modal Usaha (SKU kelurahan, foto usaha, rincian modal, laporan harian 1 bulan, pernyataan bebas hutang riba/bank keliling - PIC: Haidar); (5) Bantuan Bedah Rumah (rekomendasi Dinas Perkim, sertifikat rumah, PBB, foto kondisi, RAB - PIC: Welly); (6) Bantuan Kemanusiaan (surat bencana, bukti kepemilikan, foto kondisi, RAB); (7) Bantuan Hutang Piutang kontrakan/PDAM (KTP pemberi hutang, surat bermaterai 10.000, saksi Ketua RT stempel basah, saksi Tokoh Ulama, rekening pemberi hutang).',
  },
  {
    question: 'Bagaimana alur proses pengajuan bantuan hingga penyaluran?',
    answer:
      'Alur pengajuan dimulai dari: (1) Pengisian formulir permohonan mandiri secara online atau ke kantor BAZNAS, (2) Verifikasi kelengkapan berkas administrasi oleh tim amil, (3) Survei faktual ke tempat tinggal mustahik oleh tim asesor lapangan, (4) Sidang pleno komisioner BAZNAS untuk penetapan persetujuan dan nominal bantuan, dan (5) Penyaluran bantuan secara transparan.',
  },
  {
    question: 'Berapa lama estimasi waktu proses verifikasi hingga pencairan?',
    answer:
      'Waktu proses rata-rata adalah 3 sampai 7 hari kerja sejak dokumen dinyatakan lengkap oleh tim verifikasi. Untuk kasus darurat medis (kesehatan darurat rumah sakit), verifikasi dilakukan melalui penanganan cepat (quick response).',
  },
  {
    question: 'Bagaimana cara melacak status permohonan bantuan saya?',
    answer:
      'Anda dapat melacak posisi dan progres permohonan Anda secara mandiri kapan saja melalui menu "Cek Status Pengajuan" pada portal ini dengan memasukkan 16 digit NIK KTP Anda atau Nomor Registrasi BAZNAS (BAZ.KT-2-PK-...).',
  },
];

export function PublicFaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section aria-label="FAQ" className="min-w-0">
      {/* Header */}
      <div className="mx-auto mb-10 max-w-2xl space-y-2 text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-100/80 px-3 py-1 text-xs font-bold text-emerald-950">
          <HelpCircle className="size-3.5 text-emerald-800" />
          <span>Pusat Informasi &amp; Tanya Jawab</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-950">
          Pertanyaan yang Sering Diajukan (FAQ)
        </h2>
        <p className="text-sm text-slate-600 font-medium">
          Jawaban lengkap seputar prosedur, kriteria, dan tata cara pengajuan bantuan mustahik BAZNAS Kota Tangerang.
        </p>
      </div>

      {/* Accordion List */}
      <div className="mx-auto max-w-3xl space-y-3">
        {FAQ_LIST.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              className={`overflow-hidden rounded-2xl border-2 transition-all duration-200 ${
                isOpen
                  ? 'border-emerald-600 bg-emerald-50/20 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleFaq(idx)}
                className="flex w-full items-center justify-between p-5 text-left font-bold text-slate-950 transition-colors cursor-pointer sm:px-6"
                aria-expanded={isOpen}
                aria-controls={`faq-answer-${idx}`}
              >
                <span className="text-sm sm:text-base font-extrabold pr-4 text-slate-900">
                  {faq.question}
                </span>
                <div
                  className={`size-8 shrink-0 rounded-lg flex items-center justify-center border transition-all duration-200 ${
                    isOpen
                      ? 'bg-emerald-700 text-white border-emerald-700 rotate-180'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  <ChevronDown className="size-4.5" />
                </div>
              </button>

              {isOpen && (
                <div id={`faq-answer-${idx}`} className="border-t border-emerald-100 px-5 pb-5 pt-3 text-xs sm:text-sm font-medium leading-relaxed text-slate-700 sm:px-6">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
