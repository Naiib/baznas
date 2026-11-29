Subtask untuk Frontend Manager guna memimpin dan melaksanakan **Tahap 2 & 3: Implementasi Frontend & UI/UX** berdasarkan mandat menyeluruh hasil rapat tanggal 8 November 2026 pada parent issue [MKA-189](mention://issue/01a1bb0e-9e54-7c82-8e6f-c345a1bced71) dan arahan pemilik proyek untuk menyelesaikan seluruh pekerjaan yang dibutuhkan.

## Ruang Lingkup Implementasi Frontend

### 1. Dashboard, Navigasi Utama & Interaksi Kartu (Bagian A)
- **Struktur Header Utama**: Sederhanakan navigasi utama amil menjadi tepat 3 menu:
  1. Beranda (`/penyaluran`)
  2. Data Mustahik (`/penyaluran/mustahik`)
  3. Data Penyaluran (`/penyaluran/data` sebagai landing komparasi global)
- **Landing Komparasi Global**: Gantikan dropdown Program Pilar lama dengan kartu komparasi data global yang informatif (kategori/program, jumlah penerima, nominal tersalur, status/perkembangan, periode). Pastikan data berasal dari endpoint aktual, bukan nilai statis/seed.
- **Interaksi Kartu**: Hilangkan outline/border card ketika card diklik; berikan respons visual aktif/hover yang halus dan konsisten. Setiap kartu dapat diklik untuk membuka panel/halaman rincian lengkap.
- **Akses Sekunder**: Sediakan tombol/link akses sekunder menuju **Peta Sebaran** (`/penyaluran/peta`) dan **Portal Mustahik** (`/portal-mustahik` dan `/cek-pengajuan`). Pertahankan URL lama sebagai deep link/alias.

### 2. Modul Data Mustahik (Bagian B)
- **Tampilan & Navigasi Data**: Tampilkan seluruh data mustahik dari database dengan dukungan pencarian, sortir multi-kolom, filter status/kategori, dan pagination yang jelas.
- **Edit Data Mustahik**: Sediakan form/modal edit informasi mustahik, validasi form, modal konfirmasi sebelum simpan, dan penampil riwayat perubahan (mencatat siapa pengguna yang mengubah, waktu perubahan, dan field yang berubah). Pastikan histori pengajuan, asesmen, dan penyaluran terdahulu tetap terlindungi.
- **Pengecekan Desil**: Tambahkan link resmi pengecekan desil tepat di bawah informasi desil pada formulir.
- **Riwayat Pengajuan Bantuan**:
  - Jika pilihan \"Pernah Mengajukan\" = \"Tidak\", sembunyikan bagian riwayat pengajuan.
  - Jika \"Ya\", tampilkan dropdown Bulan (Januari–Desember) dan Tahun (dropdown 2015 s.d. tahun berjalan).
- **Unggahan Dokumen Pendukung**:
  - Ubah kapasitas unggahan dari 1 menjadi maksimal 3 dokumen (KTP/KK, Surat Rekomendasi Kelurahan/UPZ, Dokumen Pendukung Kasus).
  - Tampilkan nama file, ukuran, dan status unggahan.
  - Sediakan tombol ganti (replace) dan hapus (delete) berkas sebelum formulir dikirim.
  - Terapkan validasi format (PDF, JPG, PNG) dan ukuran (maks 5MB).

### 3. Modul Penyaluran & Pengelolaan Program (Bagian C)
- **Pengelolaan Program**: Buat tampilan rincian per program (ZChicken, ZMart, dan program lainnya) mencakup dashboard program, daftar penerima manfaat, status pelaksanaan, asesmen, dokumentasi, dan laporan perkembangan.
- **Segregasi Peran**: Bedakan tampilan dan aksi antara Staff (hanya program/kasus yang ditugaskan) dan Super Admin (seluruh program dan data).
- **Ringkasan Program**: Buat kartu ringkasan (Total Program, Program Aktif, Program Selesai, Sedang Berjalan, Jumlah Penerima Manfaat) yang dapat diklik untuk menyaring dan menampilkan rincian data aktual.
- **Pelaporan Perkembangan Usaha Mustahik**:
  - Buat form pelaporan omzet: pendapatan/omzet baseline sebelum bantuan vs omzet mingguan/bulanan pascabantuan.
  - Sediakan fasilitas unggah foto dokumentasi pemantauan usaha dan catatan evaluasi amil.
  - Tampilkan riwayat dan grafik komparasi tren perkembangan usaha penerima bantuan dari waktu ke waktu.

### 4. Manajemen Tugas, Notifikasi & Portal Mustahik (Bagian F & G)
- **Dashboard Tugas Amil**: Buat antarmuka manajemen tugas yang memuat tab/filter:
  - Tugas Saya
  - Tugas Divisi
  - Tugas Menunggu Persetujuan
  - Tugas Sedang Berjalan
  - Tugas Selesai
  - Tugas Terlambat (dengan penanda visual khusus/badge overdue)
- Urutkan daftar tugas berdasarkan tenggat waktu terdekat.
- **Pelacakan Pengajuan (Portal Mustahik)**: Pastikan halaman tracking publik (`/cek-pengajuan`) menampilkan perkembangan status secara transparan bagi mustahik (status terkini, tahapan selesai, tahapan berjalan, tanggal) tanpa mengekspos catatan internal amil atau data pribadi pihak lain.

### 5. Standar Filter, Sortir & Akumulasi Laporan (Bagian H & UI/UX)
- Terapkan komponen filter seragam lintas modul: kata kunci, tanggal, minggu, bulan, tahun, status, program, divisi.
- Sediakan tampilan rekapitulasi akumulasi mingguan, bulanan, tahunan, dan keseluruhan pada halaman pelaporan.
- Pastikan desain responsif pada viewport mobile (390px), tablet (768px), hingga desktop (1440px+), mengikuti palet resmi BAZNAS tanpa layout shift.

## Aturan Teknis & Batasan Operasional
- Buat branch/worktree terisolasi.
- **Dilarang menyentuh basis data produksi `baznas_db` atau direktori live VPS `/opt/web_baznas`**.
- Delegasikan implementasi detail kepada Frontend Engineer bila diperlukan, review diff dan hasil uji, jalankan pengujian frontend (`npm run lint`, `npm run typecheck`, unit test), lalu laporkan bukti pengujian ke sub-issue ini untuk ditinjau oleh Mika.