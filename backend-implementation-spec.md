Subtask untuk Backend Manager guna memimpin dan melaksanakan **Tahap 2 & 3: Implementasi Backend & Database** berdasarkan mandat menyeluruh hasil rapat tanggal 8 November 2026 pada parent issue [MKA-189](mention://issue/01a1bb0e-9e54-7c82-8e6f-c345a1bced71) dan arahan pemilik proyek untuk menyelesaikan seluruh pekerjaan yang dibutuhkan.

## Ruang Lingkup Implementasi Backend

### 1. Otorisasi & RBAC 6 Level × 3 Divisi (Bagian E)
- Implementasikan kontrol akses 6 tingkatan pengguna pada 3 divisi (Penerimaan, Penyaluran, Keuangan):
  - Level 1: Staff (input data & tugas operasional)
  - Level 2: PIC (koordinasi operasional & pemeriksaan)
  - Level 3: Manager (pengelolaan & persetujuan berjenjang)
  - Level 4: Pelaksana & Audit (Pisahkan kapabilitas: Pelaksana mengeksekusi pencairan/pembayaran terverifikasi; Audit melakukan inspeksi log read-only tanpa eksekusi langsung)
  - Level 5: Pimpinan (akses dashboard eksekutif & laporan strategis dengan PII termasking secara default)
  - Level 6: Super Admin (pengaturan sistem teknis; akses darurat/break-glass ke data PII mentah wajib mencatat justifikasi di audit trail)
- Perbarui middleware auth agar membaca level, divisi, dan capability efektif dari basis data secara real-time (bukan hanya klaim token JWT lama).
- Terapkan middleware `requireCapability` / `requirePermission` pada seluruh route `server/index.js`, route Penyaluran P0, dan Penerimaan.

### 2. Integrasi Transaksi & Ledger Alokasi Dana (Bagian D)
- Tambahkan skema migrasi forward-only idempotent untuk pembukuan alokasi dana:
  - `fund_allocations`: pos alokasi dana dari transaksi Penerimaan yang disahkan.
  - `fund_commitments`: pengikatan pagu dana untuk pengajuan/PPD Penyaluran.
  - `fund_ledger_entries`: buku besar mutasi (debit/kredit) terpadu.
- Cegah defisit anggaran: komitmen penyaluran hanya dapat dibuat jika saldo alokasi mencukupi.
- Sediakan API alokasi, komitmen, rekonsiliasi kas, dan verifikasi status pencairan PPD.

### 3. Modul Data Mustahik & Dokumen (Bagian B)
- **Histori Delta**: Tambahkan tabel `mustahik_change_events` untuk mencatat field delta `old_value` vs `new_value`, user ID pelaku, level/divisi, dan timestamp pada setiap perubahan data mustahik.
- **Validasi Dokumen**: Batasi maksimal 3 dokumen per pengajuan (KTP/KK, Rekomendasi Kelurahan/UPZ, Dokumen Pendukung Kasus). Terapkan validasi server-side berdasarkan magic bytes (bukan hanya header/ekstensi), kapasitas maks 5MB per berkas, serta mekanisme replace/delete yang aman.
- **Validasi Riwayat Pengajuan**: Endpoint penerima data harus memvalidasi bulan (Januari–Desember) dan tahun (2015 s.d. tahun berjalan).
- **Pengecekan Desil**: Pastikan data desil tervalidasi dan endpoint menyediakan referensi URL resmi verifikasi desil.

### 4. Pelaporan Perkembangan Usaha Mustahik (Bagian C)
- Buat skema database:
  - `beneficiary_business_profiles`: baseline omzet usaha sebelum bantuan, jenis usaha, program terkait (ZChicken, ZMart, dll.).
  - `business_progress_reports`: pelaporan omzet mingguan atau bulanan secara periodik, catatan amil pemantau, dan tanggal lapor.
  - `business_progress_files`: lampiran foto pemantauan lapangan dan asesmen usaha.
- Sediakan API CRUD draft, submit, review laporan omzet, serta riwayat tren perkembangan usaha penerima manfaat.

### 5. Mesin Tugas, Notifikasi & Proteksi Tracking (Bagian F & G)
- Buat entitas `work_tasks` independen dengan atribut: judul, deskripsi, divisi, penanggung jawab, PIC, prioritas, deadline/tenggat (`due_at`), status (`pending`, `in_progress`, `completed`, `cancelled`).
- API penugasan dengan filter: Tugas Saya, Tugas Divisi, Menunggu Persetujuan, Berjalan, Selesai, Terlambat (dihitung dinamis: `due_at < now AND status NOT IN ('completed', 'cancelled')`).
- Urutkan tugas berdasarkan tenggat terdekat secara default.
- **Proteksi Tracking Publik**: Endpoint `/api/public/lacak/:query` hanya mengembalikan allowlist status dan milestone publik; dilarang membocorkan catatan internal amil atau data pribadi verifikator.

### 6. Standar Filter, Sortir & Akumulasi Laporan (Bagian H)
- Sediakan endpoint filter terpadu: kata kunci, rentang tanggal, minggu, bulan, tahun, status, program, divisi.
- Sediakan endpoint agregasi data riil untuk periode mingguan, bulanan, tahunan, dan keseluruhan pada Penerimaan, Keuangan, dan Penyaluran.

## Aturan Teknis & Batasan Operasional
- Buat branch/worktree terisolasi.
- **Dilarang menyentuh basis data produksi `baznas_db` atau direktori live VPS `/opt/web_baznas`**. Gunakan database testing/staging terisolasi.
- Seluruh perubahan database harus menggunakan file migrasi forward-only yang idempotent.
- Delegasikan implementasi detail kepada Backend Engineer bila diperlukan, review diff dan hasil uji, lalu laporkan bukti pengujian ke sub-issue ini untuk ditinjau oleh Mika.