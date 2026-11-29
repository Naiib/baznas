## RKAT, COA, dan kontrak formulir P0

### Master accounts

- `rkat_accounts`: `code`, `name`, `fiscal_year`, `budget_amount`, `division`, `is_active`.
- `coa_accounts`: `code`, `name`, `category`, `division`, `normal_balance` (`debit` / `credit`), `is_active`.
- `rkat_coa_mappings`: `rkat_id`, `coa_id`, `allocation_percentage` (lebih dari 0 sampai 100), `notes`, `is_active`; pasangan RKAT/COA unik.
- Mutasi memerlukan capability `keuangan:system:manage`, `system:manage`, atau `*:system:manage`, atau level/role super admin, admin, pimpinan, atau manager pada divisi Keuangan. Staff, PIC, audit, dan manager divisi lain ditolak (`403`).
- Kebijakan baca: seluruh endpoint GET RKAT, COA, dan mapping hanya memerlukan autentikasi; semua pengguna terautentikasi (termasuk Staff, PIC, Audit, dan manager non-Keuangan) dapat membaca daftar. Endpoint GET template dokumen juga mengikuti autentikasi yang sama.
- Account RKAT awal mengikuti referensi repo `server/seed_data.js`: Tangerang Cerdas, Tangerang Makmur, Tangerang Sehat, Tangerang Peduli, dan Tangerang Takwa. Baris awal bertahun fiskal 2026 dengan pagu 0 sebagai placeholder; anggaran harus diisi pengelola.

### Endpoint

- `GET/POST /api/rkat/accounts`; filter GET: `fiscal_year`, `division`, `is_active`.
- `PUT/DELETE /api/rkat/accounts/:id`; DELETE menonaktifkan (soft delete).
- `GET/POST /api/coa/accounts`; filter GET: `category`, `normal_balance`, `is_active`.
- `PUT /api/coa/accounts/:id`.
- `GET/POST /api/rkat-coa-mappings`; DELETE `/api/rkat-coa-mappings/:id`.
- `GET /api/penyaluran/document-templates` menyajikan field dan urutan approval kontrak formulir.

### Pemetaan dokumen fisik ke P0

Pemetaan berikut diturunkan dari empat lampiran issue yang diunduh dan dibaca. Assessment Langsung memuat suami/istri/anak, kepemilikan rumah, kesesuaian alamat KTP, kontrakan, pekerjaan/penghasilan tiap anggota, permohonan, dan riwayat pengajuan; seluruhnya sudah merupakan source fields artifact Assessment P0. F-BPP/04 memuat petugas dan kontak surveyor, hari/tanggal/metode, 5W+1H, empat bukti foto (depan rumah, interior, wawancara, hasil Had Kifayah), indeks rumah/harta/pendapatan, Likert spiritual 1–5, dan rekap prioritas. Payload `f_bpp_04` kini diterima dalam `POST /api/penyaluran/mustahik/:id/assessment/drafts`, `PUT /api/penyaluran/mustahik/:id/assessment/:assessmentId`, serta submit workflow. Draft menyimpannya di JSON payload artifact yang sama; submit memasukkannya ke canonical assessment snapshot/hash. DTO menampilkannya di `data.source_fields.f_bpp_04` selama draft dan `data.snapshot_json.f_bpp_04` setelah submit. Kontrak nested field divalidasi (termasuk empat foto dan kategori Had Kifayah); lampiran fisik meminta foto tersebut.

F-BPP/06 berisi klasifikasi program, tujuan, asnaf, sumber dana Zakat/Infak, penerima (individu/keluarga/kelompok), nama/status/jumlah/alamat, total dana dan lima pengesahan berurutan: Relawan BPP, Kabid II, Kepala SAI, Wakil Ketua II, Ketua BAZNAS Kota Tangerang. Urutan tersebut selaras dengan approval P0 yang telah ada (`proposed`, `examined`, `ashnaf_verified`, `responsible_acknowledged`, `approved`).

F-PKP/03 berisi nomor form/transaksi, pemohon/jabatan, jumlah dan terbilang, tujuan, pilihan sumber dana Zakat/Infak-Shodaqoh/DSKL/Hibah, pilihan uang muka/reimbursement/pembayaran/lain-lain, rekening bank, tiga baris RAB register/uraian/jumlah, tanggal dan enam pengesahan: Staff BPP, Kabid BPP, Wkl. II, Kabag PKP, Plh. Wkl. III, Ketua. P0 PPD sudah menyediakan sumber dana, tipe pembayaran, bank, RAB, terbilang, dan snapshot; print layout harus mengisi tiga rangkap.

### Data COA awal

Empat lampiran sumber hanya memuat formulir pengajuan dan sumber dana, bukan daftar Chart of Accounts, kode, nama akun, atau saldo normal. Karena instruksi melarang mengarang isi, migrasi belum memasukkan baris COA fiktif. Master COA mulai kosong dan siap diisi dari daftar resmi PKP/PSAK 109; keputusan/pemberian daftar resmi diperlukan untuk memenuhi seed COA produksi.
