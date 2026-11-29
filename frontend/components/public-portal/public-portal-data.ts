// Canonical contact, address, services, and Banten network data for BAZNAS Kota Tangerang
// Synchronized with official reference: LAYANAN.xlsx

export const BAZNAS_OFFICE_ADDRESS =
  'Jl. Nyimas Melati No. 21 A Kel. Sukarasa Kec. Tangerang, Kota Tangerang, Banten 15111';

export const BAZNAS_WHATSAPP_PHONE = '085159008423';
export const BAZNAS_WHATSAPP_PHONE_SECONDARY = '081284418886';
export const BAZNAS_HOTLINE_PHONES = ['081284418886', '085159008423'];

export const BAZNAS_WHATSAPP_URL =
  'https://wa.me/6285159008423?text=Assalamu%27alaikum%20Admin%20BAZNAS%20Kota%20Tangerang,%20saya%20ingin%20bertanya%20seputar%20layanan%20bantuan%20mustahik';

export const BAZNAS_PHONE = '(021) 5534906';
export const BAZNAS_OPERATIONAL_HOURS = 'Senin – Jumat (08.00 – 16.00 WIB)';

export interface BaznasServiceRequirementGroup {
  category?: string;
  items: string[];
}

export interface BaznasServiceItem {
  no: number;
  id: string;
  name: string;
  pilar: string;
  pic: string;
  summary: string;
  generalRequirements: string[];
  specificRequirements: BaznasServiceRequirementGroup[];
}

export const BAZNAS_GENERAL_REQUIREMENTS: string[] = [
  'Fotokopi KTP dan Kartu Keluarga (KK) — Wajib Domisili Kota Tangerang',
  'Surat Keterangan (ASLI) Kelurahan setempat sesuai permohonan bantuan',
  'Form Rekomendasi UPZ Kecamatan (atau DKM Masjid setempat)',
  'Form Permohonan Bantuan Mustahik resmi dari BAZNAS Kota Tangerang',
];

export const BAZNAS_SERVICES: BaznasServiceItem[] = [
  {
    no: 1,
    id: 'kesehatan',
    name: 'Bantuan Kesehatan',
    pilar: 'Kesehatan (Sehat)',
    pic: 'AZHARI',
    summary:
      'Layanan pembiayaan kuratif, tindakan medis, alat bantu medis, dan advokasi tunggakan BPJS bagi warga kurang mampu di Kota Tangerang.',
    generalRequirements: [
      'Fc KTP dan KK (Domisili Kota Tangerang)',
      'Surat Keterangan (ASLI) Kelurahan (Permohonan Bantuan Biaya Kesehatan)',
      'Form Rekomendasi UPZ Kecamatan',
      'Form Permohonan Bantuan Mustahik (Dari BAZNAS)',
    ],
    specificRequirements: [
      {
        category: 'Dokumen Medis & BPJS',
        items: [
          'Resume Medis dan Rincian Biaya Pengobatan dari Rumah Sakit/Faskes',
          'Rincian Biaya Alat / Price List Alat Medis (jika mengajukan alat kesehatan)',
          'Fotocopy Kartu BPJS Kesehatan',
          'Rincian Tunggakan BPJS Kesehatan resmi (jika ada kendala tunggakan)',
        ],
      },
    ],
  },
  {
    no: 2,
    id: 'pendidikan',
    name: 'Bantuan Pendidikan',
    pilar: 'Pendidikan (Cerdas)',
    pic: 'AIDA',
    summary:
      'Pemberian bantuan pembebasan tunggakan SPP/biaya sekolah, tebus ijazah tertahan, hingga bantuan perkuliahan S1 putra-putri dhuafa Kota Tangerang.',
    generalRequirements: [
      'Fc KTP dan KK (Domisili Kota Tangerang)',
      'Surat Keterangan (ASLI) Kelurahan (Permohonan Bantuan Biaya Pendidikan/Kuliah)',
      'Form Rekomendasi UPZ Kecamatan',
      'Form Permohonan Bantuan Mustahik (Dari BAZNAS)',
    ],
    specificRequirements: [
      {
        category: 'Jenjang SD, SMP, SMA dan Tebus Ijazah',
        items: [
          'Fc Kartu Pelajar siswa',
          'Surat Keterangan aktif sekolah',
          'Surat Keterangan Lulus (khusus program Pengambilan/Tebus Ijazah tertahan)',
          'Rincian tunggakan dari sekolah (Berkop surat sekolah, diketik rapi, berstempel basah sekolah, dan ttd Kepala Sekolah/TU/Admin)',
          'Nomor rekening resmi Sekolah tujuan penyaluran',
        ],
      },
      {
        category: 'Jenjang Bantuan Pendidikan S1 (Perguruan Tinggi)',
        items: [
          'Fc Kartu Pelajar / Kartu Tanda Mahasiswa (KTM)',
          'Surat Keterangan aktif dari kampus/fakultas',
          'Rincian tunggakan resmi dari kampus (Berkop kampus, diketik, berstempel resmi, dan ttd pejabat kampus/TU/Admin)',
        ],
      },
    ],
  },
  {
    no: 3,
    id: 'biaya-hidup',
    name: 'Bantuan Biaya Hidup',
    pilar: 'Kemanusiaan (Peduli)',
    pic: 'WELLY',
    summary:
      'Jaring pengaman sosial dan santunan kebutuhan dasar pangan bagi lansia dhuafa, janda tidak mampu, dan keluarga prasejahtera ekstrem.',
    generalRequirements: [
      'Fc KTP dan KK (Domisili Kota Tangerang)',
      'Surat Keterangan (ASLI) Kelurahan (Permohonan Bantuan Biaya Hidup)',
      'Form Rekomendasi UPZ Kecamatan',
      'Form Permohonan Bantuan Mustahik (Dari BAZNAS)',
    ],
    specificRequirements: [
      {
        category: 'Dokumen Penyaluran Finansial',
        items: [
          'Nomor rekening pemohon (Buku Tabungan atas nama pemohon langsung)',
          'Surat pernyataan kondisi ketergantungan hidup/sosial ekonomi',
        ],
      },
    ],
  },
  {
    no: 4,
    id: 'modal-usaha',
    name: 'Bantuan Modal Usaha',
    pilar: 'Ekonomi (Makmur)',
    pic: 'HAIDAR',
    summary:
      'Pemberdayaan ekonomi mustahik to muzakki melalui stimulus modal kerja usaha mikro halal tanpa bunga dan tanpa potongan (bebas riba).',
    generalRequirements: [
      'Fc KTP dan KK (Domisili Kota Tangerang)',
      'Surat Keterangan (ASLI) Kelurahan (Permohonan Bantuan Modal Usaha)',
      'Form Rekomendasi UPZ Kecamatan',
      'Form Permohonan Bantuan Mustahik (Dari BAZNAS)',
    ],
    specificRequirements: [
      {
        category: 'Legalitas Usaha & Rencana Bisnis',
        items: [
          'Surat Izin Usaha / Surat Keterangan Usaha (SKU) dari Kelurahan setempat',
          'Foto Dokumentasi Bukti Usaha fisik yang sedang dijalankan',
          'Rincian Biaya Rencana Kebutuhan Modal Usaha (RAB sederhana)',
          'Laporan Pendapatan Harian 1 Bulan Terakhir',
          'Surat Pernyataan Tidak memiliki Hutang Riba (Bank Keliling / Pinjol / Rentenir)',
        ],
      },
    ],
  },
  {
    no: 5,
    id: 'bedah-rumah',
    name: 'Bantuan Bedah Rumah',
    pilar: 'Kemanusiaan (Peduli)',
    pic: 'WELLY',
    summary:
      'Program rehabilitasi Rumah Tidak Layak Huni (RTLH) bagi mustahik pemilik tanah/bangunan sah agar memiliki tempat tinggal yang layak, aman, dan sehat.',
    generalRequirements: [
      'Fc KTP dan KK (Domisili Kota Tangerang)',
      'Surat Keterangan (ASLI) Kelurahan (Permohonan Bantuan Biaya Bedah Rumah)',
      'Form Rekomendasi UPZ Kecamatan',
      'Form Permohonan Bantuan Mustahik (Dari BAZNAS)',
    ],
    specificRequirements: [
      {
        category: 'Legalitas Kepemilikan & Teknis Bangunan',
        items: [
          'Surat Rekomendasi Teknis dari Dinas Perkim (Perumahan & Permukiman Kota Tangerang)',
          'Fc Sertifikat Kepemilikan Rumah / Bukti Kepemilikan Tanah yang Sah (AJB/Girik)',
          'Fc Bukti Pembayaran PBB (Pajak Bumi dan Bangunan) Terakhir',
          'Foto Kondisi Rumah Terkini (tampak depan, dalam, atap, dan kamar mandi)',
          'Sertakan Rencana Anggaran Biaya (RAB) perbaikan fisik rumah',
        ],
      },
    ],
  },
  {
    no: 6,
    id: 'kemanusiaan',
    name: 'Bantuan Kemanusiaan',
    pilar: 'Kemanusiaan (Peduli)',
    pic: 'WELLY',
    summary:
      'Respon cepat kedaruratan musibah, korban kebakaran, banjir, bencana alam, serta santunan darurat dhuafa di wilayah Kota Tangerang.',
    generalRequirements: [
      'Fc KTP dan KK (Domisili Kota Tangerang)',
      'Surat Keterangan (ASLI) Kelurahan (Permohonan Bantuan Kemanusiaan / Musibah)',
      'Form Rekomendasi UPZ Kecamatan',
      'Form Permohonan Bantuan Mustahik (Dari BAZNAS)',
    ],
    specificRequirements: [
      {
        category: 'Evidensi Bencana & Kerusakan',
        items: [
          'Fc sertifikat / bukti kepemilikan atau surat tinggal di lokasi terdampak',
          'Fc Bukti Pembayaran PBB Terakhir (bila objek milik pribadi)',
          'Foto Kondisi Rumah / Tempat Kejadian Musibah Terkini',
          'Sertakan Rencana Anggaran Biaya (RAB) pemulihan darurat',
        ],
      },
    ],
  },
  {
    no: 7,
    id: 'hutang-piutang',
    name: 'Bantuan Hutang Piutang (Kontrakan & PDAM)',
    pilar: 'Gharimin (Peduli)',
    pic: 'WELLY',
    summary:
      'Advokasi dan penyelesaian tunggakan hutang darurat non-riba mustahik dhuafa (khusus tunggakan kontrakan tempat tinggal darurat dan air bersih PDAM).',
    generalRequirements: [
      'Fc KTP dan KK (Domisili Kota Tangerang)',
      'Surat Keterangan (ASLI) Kelurahan (Permohonan Bantuan Biaya Hutang Piutang)',
      'Form Rekomendasi UPZ Kecamatan',
      'Form Permohonan Bantuan Mustahik (Dari BAZNAS)',
    ],
    specificRequirements: [
      {
        category: 'Verifikasi Tunggakan, Saksi & Surat Bermaterai',
        items: [
          'Fc KTP dan KK Pemberi Hutang (Pemilik Kontrakan / Pihak Terkait)',
          'Bukti / Surat Perjanjian Pemberi Hutang dan Penghutang bermaterai Rp 10.000 (tanda terima bukti saat pemberian pinjaman/tunggakan)',
          'Saksi 1: Ketua RT setempat (dilengkapi Fc KTP Ketua RT dan stempel basah RT)',
          'Saksi 2: Tokoh Ulama Setempat (dilengkapi Fc KTP Tokoh Ulama)',
          'Fc Bukti Pembayaran / Tunggakan Tagihan (Kuitansi kontrakan / rekening PDAM)',
          'Nomor Rekening resmi Pemberi Hutang untuk transfer penyelesaian langsung',
        ],
      },
    ],
  },
];

export interface BaznasBantenOffice {
  name: string;
  isKotaTangerang?: boolean;
  address: string;
  phone: string;
  website: string;
}

export const BAZNAS_BANTEN_NETWORK: BaznasBantenOffice[] = [
  {
    name: 'BAZNAS Kota Tangerang',
    isKotaTangerang: true,
    address: 'Jl. Nyimas Melati No. 21A, Sukarasa, Kota Tangerang',
    phone: '081284418886 / 085159008423',
    website: 'kotatangerang.baznas.go.id',
  },
  {
    name: 'BAZNAS Provinsi Banten',
    address: 'Jl. Ki Fatoni No. 54, Pegantungan, Kec. Serang, Kota Serang',
    phone: '(0254) 220234',
    website: 'baznasbanten.id',
  },
  {
    name: 'BAZNAS Kota Tangerang Selatan',
    address: 'Jl. Maruga Raya RT 05 RW 04, Serua, Ciputat, Tangerang Selatan',
    phone: '087885502260',
    website: 'baznaskotatangsel.id',
  },
  {
    name: 'BAZNAS Kabupaten Tangerang',
    address: 'Gedung Islamic Center, Jl. Islamic Center No. 1, Citra Raya, Panongan',
    phone: '(021) 12345678',
    website: 'baznaskabtangerang.id',
  },
  {
    name: 'BAZNAS Kota Serang',
    address: 'Jl. Jenderal Ahmad Yani No. 8, Cipare, Kota Serang',
    phone: '02548487657',
    website: 'baznaskotaserang.id',
  },
  {
    name: 'BAZNAS Kabupaten Serang',
    address: 'Jl. Yusuf Martadilaga No. 6, Benggala, Kota Baru, Serang',
    phone: '081213397840 / (0254) 217456',
    website: 'baznaskabserang.id',
  },
  {
    name: 'BAZNAS Kota Cilegon',
    address: 'Ruko Metro Cilegon Blok A.1 No. 24, Jombang, Cilegon',
    phone: '085927526800',
    website: 'baznascilegon.id',
  },
  {
    name: 'BAZNAS Kabupaten Pandeglang',
    address: 'Jl. Kesehatan No. I A, Pandeglang',
    phone: '089678777063',
    website: 'baznaspandeglang.id',
  },
  {
    name: 'BAZNAS Kabupaten Lebak',
    address: 'Jl. Abdi Negara No. 03, Rangkasbitung, Lebak',
    phone: '081213979707',
    website: 'baznaslebak.id',
  },
];
