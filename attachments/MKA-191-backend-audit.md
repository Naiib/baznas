# MKA-191 — Audit Backend Tahap 1

Tanggal audit: 8 November 2026  
Basis: branch `agent/backend-manager/7cf157faed40` dari repo BAZNAS-ERP `main`; pemeriksaan statis terhadap kode dan DDL yang tersedia di worktree. Tidak ada koneksi atau mutasi ke `baznas_db` dan `/opt/web_baznas` tidak disentuh.

## Ringkasan

Backend sudah memiliki modul nyata untuk Penerimaan, data mustahik, workflow penyaluran P0, lampiran artefak, approval, pembayaran, dan laporan. Batas utamanya adalah model otorisasi lama (role `admin`, `penyaluran`, `surveyor`, `penerimaan`, `keuangan` dengan level `staff`/`leader`/`admin`) belum dapat mengekspresikan matriks 6 level × 3 divisi yang diminta. Endpoint legacy mayoritas hanya mengecek role; sebagian rute P0 baru memakai pemeriksaan role, divisi, level, separasi aktor, revisi, dan snapshot yang lebih ketat.

Data Penerimaan dan Penyaluran tersimpan dalam domain berbeda. Ada agregasi dana Penerimaan untuk Penyaluran, tetapi belum ditemukan ledger akuntansi bersama yang mencatat alokasi, jurnal, dan posting dana secara tunggal. Field pendapatan mustahik yang tersedia adalah kondisi saat ini/asesmen, bukan rangkaian omzet usaha pascabantuan. Belum ditemukan modul tugas umum lintas divisi atau notifikasi task otomatis; `wa_logs` mencatat pesan/status mustahik dan bukan queue notifikasi/tugas internal.

## Inventaris kondisi aktual

| Area | Temuan berbasis source | Dampak |
|---|---|---|
| Entry point & auth | `server/index.js` memuat route dan middleware; `server/auth.js` tidak ada. Auth JWT, sesi `jti`, status user aktif, dan refresh `level` dari DB berjalan di `authenticateToken` (`server/index.js`); `role`/`division` pada actor berasal dari claim token. `server/access-policy.js` berisi `requireAuth` / `requireAnyRole`; route menggunakan alias `requireRole`. | Kontrak auth tersebar; tidak ada policy matrix terpusat untuk semua endpoint. Perubahan role/division user tidak terlihat di token sampai login ulang; perlu invalidate/reload claims atau baca effective actor dari DB per request. |
| User / RBAC | `users` memiliki `role`, `division`, `level`; komentar schema menyebut role admin/penyaluran/penerimaan/surveyor dan level staff/leader/admin. `access-policy.js` memakai allow-list permission; middleware route legacy memakai allow-list role. | Enam tier dan kombinasi tier-divisi belum menjadi kontrak yang enforced konsisten. |
| Mustahik | `mustahik` menyimpan biodata, status, jumlah pendapatan/pengeluaran bulanan, scoring, `workflow_version/mode`, archive; `applications`, `assessments`, `mpzis`, `ppd`, `documents`, `wa_logs` terkait melalui mustahik/application. CRUD legacy ada; hard delete dinonaktifkan; public application/tracking tersedia. | Histori pengajuan/asesmen/penyaluran dipertahankan lewat record terpisah. Update biodata legacy tidak membentuk field-delta audit generik. |
| Audit | `approval_decisions` append-only secara kontrak kode, `activity_logs` generik, Penerimaan memiliki `penerimaan_audit_events` dengan `changes` JSON old/new; P0 memiliki `artifact_approvals`, `artifact_access_events`, hash/snapshot. | Coverage berbeda antar domain. `activity_logs` bukan field-level immutable audit trail universal; audit log perlu cakupan mustahik dan admin override yang seragam. |
| Lampiran | Legacy `documents` menyimpan metadata/path dan terhubung ke mustahik; upload umum membatasi 10 MiB/file dan 5 file/request serta mengecek MIME + ekstensi PDF/JPEG/PNG; public legacy membatasi 5 MiB dan 15 file. P0 `artifact_files` menyimpan MIME, bytes, SHA-256 dan binding revisi artefak, namun upload route P0 1 file/request. | Batas 3 dokumen per permohonan belum ditegakkan sebagai kuota bisnis/relasi aplikasi; validasi berdasarkan MIME header + extension tidak membuktikan tipe dari bytes. |
| Penerimaan | Ada transaksi, muzakki, channel/account, batch rekonsiliasi, statement lines, matches, approvals, receipts, raw events, import jobs, audit, export jobs. Endpoint mencakup intake, validasi/approval/reject/reversal, rekonsiliasi, laporan, pengaturan/master data. | Sumber penerimaan telah terstruktur; posting ke ledger/alokasi Penyaluran belum ditemukan sebagai kontrak akuntansi idempotent end-to-end. |
| Workflow Penyaluran | Legacy status transition dan endpoint keputusan masih ada. P0 menambahkan draft/submit/review asesmen, approval MPZIS, persetujuan/cek/pembayaran PPD, verifikasi pembayaran, konfirmasi mustahik, receipt dan completion. `workflow_version`, actor separation, snapshots/hashes, idempotency, audit, feature flag/cutover tersedia. | P0 memenuhi banyak prasyarat approval; sebagian legacy route tetap ada dan perlu terus dikunci saat cutover. PIC per langkah/case assignment ada dasar `mustahik_case_assignments`, tetapi bukan task/notification engine lengkap. |
| Usaha mustahik | Pendapatan/pengeluaran saat ini, `income_notes`, catatan/narasi assessment, dan foto assessment ada. | Belum ada tabel/API eksplisit untuk omzet sebelum bantuan, pengukuran mingguan/bulanan, periodisasi, pelapor, foto perkembangan, atau baseline-vs-follow-up. |
| Tugas / notifikasi | Tidak ditemukan tabel/task route umum. `wa_logs` menyimpan status pesan portal/WA; penerimaan juga memiliki provider/import/export job. | Belum ada penugasan internal lintas divisi, SLA/overdue, atau generator notifikasi tugas yang terjadwal. |
| Agregat & laporan | Dashboard/list/report Penerimaan dan Penyaluran ada; filter periode dan endpoint agregasi tersedia, termasuk `getPenerimaanAggregatesForPenyaluran`. | Perlu satu kontrak definisi periode/status/nilai neto dan rekonsiliasi angka dashboard terhadap baris transaksi; agregat penerimaan bukan bukti dana telah diposting/disetujui untuk disalurkan. |
| Skema & startup | `server/schema.sql` adalah DDL PostgreSQL, sedangkan `server/db.js` memuat bootstrap/schema compatibility dan seed. Ada migration runner/versioned migrations, termasuk migrasi P0. | Perubahan baru harus berupa migrasi versioned forward-only/idempotent, diuji hanya pada DB disposable/staging. Jangan menjalankan `initDb` terhadap production. |

## Matriks otorisasi target 6 level × 3 divisi

Matriks berikut adalah **usulan least-privilege untuk konfirmasi pemilik**, bukan klaim hak akses yang sudah tersedia. `R` = baca dalam divisi/record yang ditugaskan; `W` = membuat/mengubah draft operasional; `A` = review/approval berjenjang; `X` = eksekusi/pencatatan; `AUD` = audit baca lintas proses; `—` = tidak ada akses rutin. Pemilik perlu menetapkan apakah Level 4 audit dapat membaca data pribadi penuh atau hanya data termasking.

| Level | Penerimaan | Penyaluran | Keuangan | Cakupan endpoint (kelompok API) |
|---|---|---|---|---|
| 1 Staff | R/W transaksi draft, muzakki, bukti, import draft | R/W kasus yang ditugaskan, intake, assessment draft, dokumen | R transaksi/PPD yang ditugaskan; belum posting/approval | `/api/penerimaan/transaksi*`, `/muzakki*`, `/penyaluran/mustahik*` workspace/assessment draft dan legacy mustahik; `/ppd*` baca. |
| 2 PIC | R/W operasional + koordinasi batch; submit/resolve sesuai kebijakan | R/W kasus tim, assign PIC, submit asesmen/MPZIS/PPD; review bila bukan creator/submitter | R/W rekonsiliasi/cek kelengkapan; tanpa self-approve | Endpoint operasional di atas + `/rekonsiliasi/batches*`, `/assessment/:id/submit`, `/review`, `/mpzis*`, `/ppd*`; akses assignment perlu API baru. |
| 3 Manager | A transaksi flagged, tutup batch, reversal sesuai limit; master data tidak otomatis | A keputusan tahap dan pemantauan divisi; completion hanya sesuai delegasi | A/cek keuangan sesuai limit dan pemisahan aktor | Penerimaan `approve/reverse/close`, reports; Penyaluran approvals + reports; Keuangan finance-check/approve API baru atau grant P0 yang eksplisit. |
| 4 Pelaksana & Audit | R operasional lintas case sesuai tugas; AUD audit penerimaan | X proses yang sudah disetujui; AUD keputusan/artefak; tanpa mengubah hasil audit sendiri | X pembayaran setelah approval; AUD payment/audit | Audit routes read-only terpisah; payment execute hanya dengan dual control. Arti gabungan “Pelaksana & Audit” perlu dipisah kapabilitasnya agar separation-of-duties tidak rusak. |
| 5 Pimpinan | R dashboard/report agregat dan audit summary; tanpa detail identitas default | R dashboard/report strategis + status pipeline; tanpa write rutin | R dashboard kas/komitmen/realisasi; tidak approve transaksi sendiri | `/overview`, `/laporan` read-only dengan row/field masking; pimpinan dapat berasal dari tiap divisi. |
| 6 Super Admin | Konfigurasi teknis; break-glass terjustifikasi dan tercatat, tanpa approval bisnis rutin | Konfigurasi/recovery terbatas; tidak melewati approval/actor separation | Konfigurasi teknis; tidak membuat/approve jurnal atau pembayaran rutin | `/api/auth/users*`, `/api/cache*`, recovery/admin routes; semua akses istimewa harus audit dan alasan. Sesuai guard P0, admin sekarang dibatasi pada cross-case audit dan recovery khusus. |

### Pemetaan endpoint aktual ke kapabilitas target

Daftar ini mengelompokkan route dari `server/index.js` dan `server/penyaluran-p0/routes.js`; tiap route pada kelompok yang sama perlu policy yang sama hanya setelah pemeriksaan variasi operasinya.

| Kelompok route aktual | Middleware / policy saat ini | Level target yang disarankan |
|---|---|---|
| `/api/auth/login`, `/api/auth/me`, `/api/auth/logout`; `/api/health`; public `/api/public/*` tracking/intake | login rate-limit; me/logout authenticated; health/public route terbuka dengan rate limit/validasi | Public: tanpa role untuk tracking minimal; hindari expose data internal. Auth sendiri bukan privilege divisi. |
| `/api/auth/users*`, `/api/cache/*`, `/api/penyaluran/audit-decisions`, `/api/admin/penyaluran/*` | umumnya admin-only; P0 admin recovery lebih ketat | L6 config/recovery; L4 AUD untuk keputusan baca (read-only terpisah); admin tidak memperoleh bypass approval P0. |
| `/api/mustahik`, `/api/mustahik/:id`, stats, overview, stages, export, import; documents/upload/WhatsApp | route legacy role allow-list (`admin`, `penyaluran`, `surveyor`, kadang `keuangan`); write umumnya admin/penyaluran; legacy cutover guards pada sejumlah write | L1-L3 Penyaluran sesuai scope assignment; L4 audit read; L5 agregat; L6 break-glass saja. Tidak semua level dapat dipetakan oleh middleware saat ini. |
| `/api/penyaluran/mustahik/:id/{workspace,assessment,mpzis,ppd,artifacts,...}` (P0) | `authenticateToken` pada route; otorisasi command oleh `assertAllowed` di service dengan role+division+level+actor id, separation dan konteks artefak | L1 Staff draft, L2 PIC submit/review terpisah, L3 manager approvals/completion, L4 pelaksana hanya aksi spesifik & audit read, L5 read agregat, L6 recovery khusus. |
| `/api/penerimaan/transaksi*`, `/muzakki*`, `/rekonsiliasi/*`, `/ingestion/*`, `/laporan*`, `/pengaturan`, `/master-data/*` | sebagian besar auth + `requireRole('admin','penerimaan')`; service authority membedakan staff/leader untuk approval/reversal/close, self-approval guard dan audit | L1 draft/record, L2 PIC review/rekonsiliasi, L3 manager approval/close sesuai limit, L4 AUD read-only, L5 aggregate read, L6 config break-glass. Legacy middleware perlu dinaikkan ke capability check. |
| `/api/penyaluran/penerimaan-funds` | role admin/penyaluran/penerimaan; aggregate/read model | L3/L4 sesuai tugas; L5 agregat read. Nilai harus diberi label “sumber tersedia”, bukan “dana disetujui/terposting”. |
| `/api/penyaluran/laporan*`, `/api/activity-logs` | admin/penyaluran/surveyor | L1-L3 sesuai divisi/scope; L4 AUD; L5 hanya agregat. Field-level masking belum dikontrak seragam. |

Role-to-route konkret yang diputuskan perlu menjadi konfigurasi permission versioned, bukan menjadikan “level” string sebagai role baru. Pertahankan distinction antara division membership, level authority, record assignment, operation permission, dan data scope.

## Integrasi transaksi Penerimaan → Keuangan → Penyaluran

### Saat ini

1. Penerimaan mempunyai `penerimaan_transactions` (nominal gross/fee/net, status, account/channel, reconciliation batch), approval/reconciliation/audit dan unique transaction/receipt identifiers.
2. Penyaluran menyimpan artefak kasus serta PPD, termasuk rekening terenkripsi, rincian RAB, pembayaran, bukti, konfirmasi penerima, receipt snapshots/hashes.
3. Route `/api/penyaluran/penerimaan-funds` dan `getPenerimaanAggregatesForPenyaluran` membaca agregat lintas domain.
4. Tidak ditemukan tabel alokasi/transfer ledger yang menghubungkan transaksi Penerimaan disetujui → budget source → komitmen PPD → pembayaran. Karenanya angka dana masuk tidak boleh otomatis dianggap saldo tersedia untuk penyaluran.

### Usulan dan impact database

Jangan mengubah atau mengganti tabel lama pada langkah pertama. Setelah keputusan akuntansi, tambahkan skema append-only yang terpisah:

- `fund_allocations`: `id`, source transaction/batch/account, fund restriction/type, allocation reference, amount minor-unit, currency, effective date, status, approved_by, correlation id; unique idempotency/reference dan FK ke sumber Penerimaan.
- `fund_commitments`: mengaitkan `ppd_id`/program dan allocation dengan amount, status, dan waktu; constraint total committed ≤ allocated via transaksi/locking service (bukan CHECK lintas-row).
- `fund_ledger_entries`: debit/kredit immutable untuk receipt, allocation, commitment, release, payment, reversal; source type/id, external reference, actor, timestamp, correlation/idempotency key; reversal sebagai entry berlawanan, bukan update/hapus.
- Indeks calon: `(fund_type,effective_at,status)`, `(source_transaction_id)`, `(allocation_id,status)`, `(ppd_id)`, unique `(source_system,external_reference)` dan idempotency key.
- FK harus `ON DELETE RESTRICT`; check amount > 0; mata uang/unit minor ditetapkan; posting/approval dan audit event satu transaksi DB. Backfill legacy hanya setelah rekonsiliasi dan approval pemilik Keuangan.

Tabel baru mengubah konsistensi, akses dan beban query; rencana perlu migration forward-only, constraint validation bertahap, backfill dry-run, reconciliation report dan rollback plan. Tidak ada DDL yang diterapkan dalam audit ini.

## Mustahik, audit, dokumen, dan pelaporan omzet

- **Audit perubahan:** buat `mustahik_change_events` append-only dengan `mustahik_id`, `application_id` nullable, actor/user ID, actor role/level/division snapshot, timestamp, correlation ID, reason, dan field delta `[{field, old, new}]`. Redact NIK/rekening/dokumen pada audit viewer/log; perubahan dan event satu transaksi. Update tidak mengubah histori pengajuan/asesmen.
- **Dokumen pengajuan:** tambah relasi dokumen ke `application_id` (nullable untuk record lama), `kind`, declared/detected MIME, bytes, SHA-256, upload actor, created/deleted timestamps, status; enforcement maksimal tiga dokumen aktif per permohonan via service + concurrency-safe locking/constraint design. File replace menjadi versi baru; jangan hard-delete evidence. Validasi magic bytes, allow-list tipe, batas per-file/total, antivirus/quarantine jika tersedia, authorization download dan storage private.
- **Perkembangan usaha:** `beneficiary_business_profiles` (application/mustahik, baseline sebelum bantuan, jenis usaha, bantuan terkait, currency/unit/periode); `business_progress_reports` (period start/end, omzet, biaya opsional hanya jika disetujui, pelapor amil, submitted_at, status); child `business_progress_files` untuk foto dengan file metadata/hash. Unique `(profile_id, period_start, period_end)` bila satu laporan/periode, FK restrict, indeks profile + period. Endpoint draft/list/create/update/submit/review dan aggregate; simpan nilai nominal tepat, jangan infer omzet dari monthly_income.

## Workflow, tugas, notifikasi, pelaporan

- Pertahankan P0 sebagai jalur otoritatif untuk kasus yang sudah cutover. Setiap transisi wajib cek expected status/version, bukti wajib, actor separation, PIC/owner, dan update + audit atomik. Publik hanya mendapat status aman allow-list melalui tracking token; tidak menerima nama internal amil, catatan audit, atau detail review.
- Buat `work_tasks` untuk title/description/division/assignee/PIC/priority/due_at/status/entity reference/created_by; `task_events` append-only; `notification_outbox` transactional + delivery attempts/idempotency untuk email/WA/in-app. Indeks `(assignee_id,status,due_at)`, `(division,status,due_at)`; overdue dihitung dari `due_at < now AND status not terminal`, bukan disimpan tanpa sinkronisasi.
- Endpoint kandidat `/api/tasks` GET/POST, `/:id` PATCH, `/:id/assignments`, `/:id/events`, `/:id/complete`; akses ditentukan division, assignment, capability, dan audit. Scheduler/outbox worker idempotent, retry terbatas dan observability; jangan mengirim notifikasi saat transaksi DB rollback.
- Kontrak report bersama harus menerima `from`, `to`, timezone, granularity, status inclusion, fund basis (gross/net/posted), division/program; kembalikan `as_of` dan sumber. Gunakan query/read model yang sama untuk dashboard dan detail drilldown, dengan test rekonsiliasi count/sum terhadap transaksi pendukung.

## Rencana endpoint dan dependensi

| Tahap | Endpoint / revisi | Dependensi |
|---|---|---|
| 0 — fondasi akses | Capability catalog, `GET /api/auth/me` menampilkan effective permissions/version; middleware `requirePermission`; batasi data scope per assignment; migrasi mapping user role lama | Keputusan 6 level, arti Pelaksana/Audit, mapping akun aktif, policy super-admin, UI/consumer compatibility. |
| 1 — audit mustahik & dokumen | `GET /api/mustahik/:id/change-history`; update route menulis delta; `POST/GET/DELETE /api/applications/:id/documents` (delete hanya draft, replace sebagai versi); enforce max 3 | Skema change event/dokumen, retention/privacy, storage private, migration legacy record, actor context. |
| 2 — usaha | `/api/mustahik/:id/business-profile`; `/business-reports` CRUD draft/submit/review; foto lampiran dan period filter | Definisi omzet, baseline date, laporan mingguan/bulanan, biaya/profit, PIC surveyor, koreksi/amendment. |
| 3 — workflow/task | `/api/tasks*`, assignment/PIC, task events, public-safe status tracking | Matrix task division, terminal states/SLA, channel notifikasi, jadwal, template dan consent penerima. |
| 4 — ledger & reporting | `/api/finance/allocations*`, commitments, ledger entries, reconciliation; report contract lintas domain | Chart of accounts/fund restrictions, gross/net, approval threshold, posting/reversal, reconciliation & backfill. |

Urutan dipilih agar authorization dan audit tersedia sebelum menambah write endpoint; ledger memerlukan keputusan accounting terlebih dahulu dan sebaiknya tidak memblokir audit mustahik/task.

## Keputusan eksplisit yang diperlukan dari pemilik proyek

1. Definisikan setiap level untuk tiap divisi dan capability spesifik; apakah level bersifat global atau per-divisi? Apakah user dapat punya lebih dari satu divisi/level?
2. Pisahkan Level 4 “Pelaksana & Audit” menjadi kapabilitas eksekusi dan audit read-only? Jika tidak, siapa mencegah audit atas transaksi yang ia laksanakan?
3. Apakah Level 5 dapat melihat data identitas/detail kasus, atau hanya agregat/termasking? Apakah Level 6 dapat melihat PII penuh dan harus memasukkan justifikasi untuk setiap break-glass?
4. Siapa yang boleh approve Penerimaan, menetapkan threshold nominal, menutup batch, melakukan reversal, dan mengubah rekening/provider/master data? Apakah maker-checker wajib untuk semua atau hanya transaksi flagged?
5. Siapa pemilik saldo dan ledger: apakah dana boleh dialokasikan hanya setelah rekonsiliasi + approval, bagaimana earmark zakat/infak/fund restriction, dan apa aturan partial payment/reversal/refund?
6. Apakah pembayaran PPD butuh finance check + finance approval + verification terpisah? Limit otorisasi dan actor separation yang berlaku?
7. Definisi omzet (gross revenue vs net), periode baseline/pelaporan, nominal bantuan terkait, pelaporan nol, koreksi/amendment, serta wajib/tidaknya foto dan frekuensi follow-up.
8. Dokumen apa yang boleh dilampirkan, batas per file/total, retention, akses internal, penghapusan saat permohonan draft ditinggalkan, serta retensi legal dokumen permohonan ditolak.
9. PIC minimum/backup pada tiap tahap, SLA/due-date, status overdue, eskalasi, kanal notifikasi, kebijakan opt-in/consent WhatsApp, serta informasi status yang aman untuk portal publik.
10. Definisi kalender minggu, zona waktu, cut-off laporan, tanggal transaksi vs tanggal posting, gross/net, status yang dihitung, dan sumber angka resmi dashboard.
11. Bolehkah record legacy tanpa application ID/actor ID dipetakan saat backfill? Siapa menyetujui kualitas dan bukti rekonsiliasi sebelum migration produksi kelak?

## Verifikasi, batas, risiko

- Dilakukan inspeksi statis terhadap `server/index.js`, `server/access-policy.js`, `server/penyaluran-p0/*`, `server/penerimaan-permissions.js`, `server/repository.js`, `server/schema.sql`, `server/db.js`, dan migration terkait. Route/middleware dan relasi DDL disebut di atas agar dapat direview langsung.
- Tidak menjalankan test/build dan tidak membuka koneksi database; issue meminta audit dan melarang database production, bukan implementasi. Test suites yang sudah ada adalah bukti coverage kode, bukan hasil test dari run audit ini.
- Risiko tertinggi sebelum implementasi: grant admin legacy yang lebih luas dari policy P0; permission antar-route yang berbeda; tidak adanya ledger bersama; audit field-delta mustahik belum universal; upload legacy bergantung pada klaim MIME/extension; scope PII untuk pimpinan/audit belum diputuskan.
- Tidak ada file aplikasi atau DDL produksi yang berubah. Satu dokumen audit ini ditambahkan pada branch terisolasi.
