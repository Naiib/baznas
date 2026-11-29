# Audit Frontend BAZNAS — 8 November 2026

## Ringkasan

Audit source read-only pada branch `agent/frontend-engineer/5eee559445d8`. Status implementasi diringkas sebagai **ada**, **perlu refactor**, **perlu baru**, atau **unknown**. Ini audit source frontend, bukan hasil uji browser, database, layanan, atau otorisasi server.

| Area | Status sekarang | Gap utama |
|---|---|---|
| Beranda dan navigasi | Perlu refactor | Dashboard amil `/penyaluran` memakai nav 4 item: Beranda, Data Mustahik, Program 5 Pilar, Peta Sebaran. Belum ada nav persis tiga item atau kartu perbandingan global yang membuka rincian aktual. |
| Mustahik | Ada + perlu refactor | Daftar/workspace P0, tahap, pencarian, profil workflow, dokumen unduh dan timeline tersedia. Pagination/sort, edit profil lama, field desil dan link resmi, tanggal/bulan pengajuan, dan batas unggah tiga dokumen belum terbukti pada workspace ini. |
| Program/penyaluran | Ada + perlu baru | Halaman Pilar dan dashboard memiliki ringkasan/tren, tetapi beberapa metrik program berasal dari seed lokal. Pelaporan omzet sebelum/sesudah bantuan, laporan perkembangan mingguan/bulanan, foto, dan catatan amil per penerima belum terlihat sebagai alur utuh. |
| Tugas/notifikasi | Perlu refactor | `/penyaluran/tugas` adalah daftar tindakan turunan status kasus dengan search dan kategori. Tidak ada tenggat/terlambat, tugas divisi, antrean persetujuan eksplisit, atau status berjalan/selesai yang terpisah. |
| Filter, rekap, responsif | Perlu refactor | Search/status/tahap ada secara lokal di beberapa daftar, laporan punya periode/search. Belum ada filter lintas-modul seragam, akumulasi periode universal, atau bukti inspeksi visual 390px/1440px pada runtime. |

## Batas dan cara audit

Yang dibaca: `frontend/app`, `frontend/components`, `frontend/lib/api`, tipe data frontend, dan tes frontend yang sudah ada. Tidak dilakukan perubahan aplikasi, data, konfigurasi layanan, staging, atau pengujian yang menulis data. Tidak menjalankan test/build.

Adapter UI meneruskan `/api/*` melalui `frontend/app/api/[...path]/route.ts` ke `INTERNAL_API_URL` (default internal `172.24.0.5:3001`) sambil meneruskan header dan body. Otorisasi endpoint, kontrak database, status code nyata, dan pemfilteran data oleh server tidak dibuktikan di audit ini; perlu dicocokkan oleh audit backend MKA-191. Guard client-side atau tombol tersembunyi bukan bukti keamanan server.

## 1. Dashboard, navigasi, dan kartu global

### Rute serta render saat ini

- `/` merender `frontend/app/page.tsx` → `PublicActionCards`, `PublicPilarSection`, FAQ, dan bantuan. Ini beranda **portal publik**, bukan dashboard amil.
- `/portal-mustahik` mengekspor ulang beranda publik. `/cek-pengajuan` menampilkan `PublicApplicationTracking`; formulir ada di `/pengajuan` dan subrute `/pengajuan/individu`, `/pengajuan/lembaga`.
- `/penyaluran` dibungkus `frontend/app/(penyaluran)/layout.tsx` (`RequireAuth` + `PenyaluranShell`) dan route menambahkan guard `admin | penyaluran | surveyor`, lalu merender `ConceptThreeDashboard`.
- `frontend/components/penyaluran/penyaluran-nav.ts` mendefinisikan empat link datar; `PenyaluranTopNav.tsx` menyembunyikan Program dari surveyor dan menyisakan Mustahik untuk role `keuangan`. Export PDF adalah aksi terpisah, bukan item rute. Portal publik dibuka melalui `getPortalUrl()`.
- Kartu Pilar di `ProgramPilarWorkspace.tsx` adalah tab seleksi (outline/border/warna aktif dan focus ring), bukan navigasi ke detail actual. Kartu/area wilayah dashboard punya hover/transition dan mengubah seleksi internal; ringkasan dashboard memakai data yang diadaptasi dari overview. Beranda publik punya action cards tautan. Tidak ditemukan audit source yang membuktikan semua kartu dashboard dapat membuka rincian aktual data.

### Sumber data dan tujuan rancangan

`ConceptThreeDashboard.tsx` memanggil `api.getPenyaluranOverview('30d')`, `getPenyaluranByKecamatan()`, dan `getPenyaluranTransactions()` melalui `frontend/lib/api/client.ts`. `dashboard-data.ts` mengadaptasi overview; ada status `ready | empty | demo`, data demo, fallback kosong, dan toggle data simulasi yang tampak di UI. Periode komponen dipatok `30d`, sementara tes menegaskan kontrol periode mandiri tidak ditampilkan. `ProgramPilarWorkspace.tsx` menginisialisasi kartu dari `PILAR_CARDS`/`program-data.ts` lalu menimpa sebagian field dari `/api/penyaluran/program`; kegagalan fetch ditelan tanpa state error. Karena nilai fallback lokal tetap ditampilkan, UI dapat memperlihatkan nilai seed ketika live API kosong/tidak cocok.

Rancangan untuk menu tiga item: (1) Beranda `/penyaluran`; (2) Data Mustahik `/penyaluran/mustahik`; (3) Data Penyaluran sebagai landing komparasi global. Pada landing ketiga, pertahankan link eksplisit **Peta Sebaran** (`/penyaluran/peta`) dan **Portal Mustahik** (`getPortalUrl()`, serta tautan tracking `/cek-pengajuan`) sebagai akses lanjutan. Pertahankan deep link lama `/penyaluran/program`, `/penyaluran/peta`, `/penyaluran/laporan`, `/penyaluran/transaksi`, `/penyaluran/tugas`; arahkan kartu/alias baru ke halaman detail yang sesuai setelah keputusan URL dan role dibuat.

Kartu komparasi perlu satu kontrak adapter ter-normalisasi: `category`, `count`, `amount`, `status/progress`, `period` (label + rentang tanggal), `source/freshness`, dan `href`/filter untuk detail. Field ini adalah **rekomendasi desain**, bukan klaim field yang sudah disediakan backend. Rekonsiliasi definisi “jumlah”, “nominal tersalur”, status dan periode dengan MKA-191 sebelum implementasi.

**Klasifikasi:** nav tiga item dan landing Data Penyaluran **perlu refactor/perlu baru**; mempertahankan link Peta/Portal **ada sebagian**; kartu global aktual serta konsistensi angka antar-kartu **perlu baru/unknown** (komponen sumber ada, kontrak agregasi global belum terverifikasi).

## 2. Mustahik

### Rute, field dan sumber data

`/penyaluran/mustahik` merender `MustahikWorkspace` (rute `dynamic = force-dynamic`) di dalam layout penyaluran. Daftar menggunakan `api.getMustahikList()` (`GET /api/mustahik`) dengan tipe `Mustahik` di `frontend/lib/api/types.ts`. Profil yang dipilih memuat `api.getP0CaseWorkspace(id)` (`GET /api/penyaluran/mustahik/:id/workspace`) dan merender `CaseWorkflowPanel`; panel tab Summary/Process/Documents/History memuat profil kasus, asesmen, MPZIS, PPD, berkas, dan timeline. Model P0 serta `revision_history`/`history` ada di `frontend/lib/api/penyaluran-p0-types.ts`.

Daftar menampilkan tahap, pencarian lokal untuk nama/NIK/no berkas/wilayah/program/asnaf, quick filter Perlu tindakan/Persetujuan/Selesai, dan antrean; tidak ada sort atau pagination pada state/UI yang diperiksa. Daftar memuat seluruh hasil satu pemanggilan list tanpa parameter pagination. Loading ditampilkan; error load daftar hanya `console.error` lalu loading selesai (tidak tampak pesan error/retry daftar). Workspace kasus memiliki loading/error dengan retry menurut `MustahikWorkspace.test.tsx`.

Tipe `Mustahik` mencakup nama, NIK, kontak, lokasi, pekerjaan, penghasilan/pengeluaran, asnaf/program, status, nominal rekomendasi/disetujui, tanggal, surveyor, asesmen dan timestamps. `P0MustahikProfile`/workspace menyediakan model lain yang lebih terstruktur. Source tidak membuktikan setiap kolom model ditampilkan di satu daftar, dan daftar ini adalah antrean pengajuan aktif, bukan editor master data seluruh mustahik.

### Edit, riwayat, desil, dan dokumen

- Workspace utama menyediakan tambah intake P0 dan impor JSON/CSV; validasi lokal wajib nama, NIK 16 digit, kecamatan, kelurahan, asnaf, program. Flag `NEXT_PUBLIC_PENYALURAN_P0_ENABLED` dapat mematikan create. Ini tidak membuktikan edit profil master. Adapter punya `updateMustahik`, tetapi UI yang diperiksa tidak memanggilnya. Konfirmasi/otorisasi aksi keputusan dirender di workflow; peran API tetap tidak diketahui.
- Tab Riwayat pada `CaseWorkflowPanel` merender `ApprovalTimeline(events={workspace.timeline || workspace.history || []})`; jenis aktor/waktu bergantung isi event. Model `history` generik/array `unknown[]` untuk beberapa objek. Revisi assessment/MPZIS/PPD juga dimodelkan. Batas retensi historis dan apakah histori pengajuan master lama tidak dapat dihapus: **unknown**, perlu kontrak backend/retensi.
- `AssessmentForm.tsx` menyediakan conditional `applied_to_baznas_before` dan hanya menampilkan `previous_application_year` bila benar. Validasi year ada; bulan dan rentang 2015–tahun berjalan tidak tampak. Link resmi cek desil belum ditemukan pada komponen yang ditelusuri. Desil tampil pada form portal pengajuan, tetapi help saat ini memberi arahan Puskesos/TKSK, bukan bukti tautan cek resmi; form asesmen memberi notifikasi bahwa kesimpulan had kifayah/desil/rekomendasi tidak dipetakan ke API itu.
- `CaseWorkflowPanel` menampilkan metadata nama, jenis, ukuran, hash/tanggal dan aksi unduh dokumen. Ini tab baca/unduh. Maksimum tiga, replace/delete dokumen pendukung, batas format/ukuran untuk berkas master: **unknown/tidak ada UI yang terbukti** pada panel kasus. Ada batasan format/ukuran pada unggahan bukti pembayaran PPD, tetapi itu kontrak dokumen lain dan tidak boleh dianggap sama.

**Klasifikasi:** workflow dan timeline **ada**; pencarian/tahap **ada**, sort/pagination **perlu refactor**; master edit, indikator desil + tautan resmi, bulan/tahun pengajuan, pengelolaan maksimal tiga dokumen **perlu baru**; detail audit field-by-field dan retensi **unknown**.

Tes yang relevan: `MustahikWorkspace.test.tsx`, `AssessmentForm.test.tsx`, `CaseWorkflowPanel.test.tsx`, `PpdWorkflow.test.tsx`, `P0Accessibility.test.tsx`; menguji perilaku UI/kontrak mock tertentu, bukan hak endpoint/API nyata atau integritas histori persisten.

## 3. Penyaluran dan program

### Rute dan render

- `/penyaluran/program` → `ProgramPilarWorkspace`; guard route `admin | penyaluran` di bawah guard layout.
- `/penyaluran` → `ConceptThreeDashboard`; overview/map/transaksi terpisah dengan loading, error, dan empty state pada dashboard.
- `/penyaluran/mustahik` → `MustahikWorkspace` / `CaseWorkflowPanel`; komponen assessment, MPZIS, PPD, payment proof, recipient confirmation, receipt, approval timeline mendukung alur kasus.
- `/penyaluran/transaksi` → `TransactionJournal`, memakai `GET /api/penyaluran/transaksi`; search dan status filter, loading/error/empty, link kembali ke penerima. Tidak ada pagination/filter tanggal yang terlihat.
- `/penyaluran/laporan` → `LaporanPenyaluranWorkspace`, memakai adapter laporan; periode dan pencarian tersedia, kategori filter, loading/error/empty dan export. `LaporanPenyaluranWorkspace`/`laporan-data.ts` perlu dicocokkan karena beberapa data/model lokal ada.
- `/penyaluran/pengaturan` → `PengaturanWorkspace`, route guard saat ini admin/penyaluran/surveyor meski nav meletakkan Settings di profil admin saja. `/penyaluran/audit` guard `admin` di route.

### Data, ringkasan, pemisahan peran

Program Pilar menampilkan jumlah/pagu/realisasi, capaian, penerima, subprogram, tren bulanan, breakdown asnaf dan wilayah. Nilai seed lokal `PILAR_CARDS`/`program-data.ts` dipakai sebagai default; `getPilarPrograms()` menimpa sebagian nilai. Status loading/error program tidak terlihat; fetch gagal ditelan. Buat ringkasan global Total/Aktif/Selesai/Berjalan/Penerima hanya setelah backend mendefinisikan status dan agregat; sekarang angka program tidak cukup untuk menyimpulkan seluruh hitungan itu aktual.

Pemisahan yang terbukti di frontend: surveyor tidak melihat link Program dari TopNav dan route Program memasang guard; keuangan menu hanya Mustahik dan `MustahikWorkspace` menyaring status FPD/PPD serta menyembunyikan intake. Decision capabilities UI menggunakan role/level/division dan membedakan admin, leader, staff pada MPZIS. Ini hanya behavior klien. Tidak ada identitas eksplisit “Super Admin” di tipe role; ada `admin`/`level: admin`. Rute halaman lain serta akses langsung juga mesti diverifikasi terhadap policy server.

Asesmen dan dokumentasi kasus tersedia melalui subkomponen P0. Saya tidak menemukan alur pelaporan omzet sebelum bantuan vs omzet mingguan/bulanan per penerima yang mengikat ke foto pemantauan, catatan amil, dan tren usaha. Trend program yang ada adalah nilai program seeded/live overview; bukan otomatis data omzet usaha penerima.

**Klasifikasi:** workflow kasus dan halaman Pilar **ada**; data program seed/live fallback dan pemisahan staf **perlu refactor**; ringkasan global valid, laporan perkembangan usaha, foto/catatan/tren per penerima **perlu baru**; asal/freshness dan otorisasi server **unknown**.

Tes relevan: `ProgramPilarWorkspace.test.tsx`, `ConceptThreeDashboard.test.tsx`, `DashboardInteractions.test.tsx`, `TransactionJournal.test.tsx`, `LaporanPenyaluranWorkspace.test.tsx`, dan test P0 workflow. Umumnya render, format, filter/status dan aksi lokal diuji; tidak membuktikan angka server atau role denial API.

## 4. Tugas dan portal tracking

`/penyaluran/tugas` → `AmilTaskCenter` dengan guard `admin | penyaluran | surveyor`. Komponen memanggil `GET /api/mustahik`, memetakan status pengajuan ke kategori administrasi/lapangan/keputusan/pencairan, menyediakan search dan kartu menuju `/penyaluran/mustahik?id=...`, loading/error/empty. Tidak ada field due date, sort deadline, penanda terlambat, divisi/penanggung jawab, tab Menunggu Persetujuan/Berjalan/Selesai, atau filter tugas saya/divisi. Yang ada adalah daftar kerja hasil inferensi status kasus, bukan sistem task/notifikasi terpisah.

Portal tracking `/cek-pengajuan` tidak memakai guard amil; `PublicApplicationTracking` memanggil `GET /api/public/lacak/:query`, menampilkan nama termasking, nomor file, program, kecamatan, tanggal diterima, status dan timeline (fase/nama/deskripsi/tanggal), serta alasan penolakan jika ditandai. Komponen tidak membaca atau merender field bernama catatan internal. Namun response server dapat memasukkan `description`/`rejection_reason`; source frontend tidak membuktikan server menyaring catatan internal. Status mana yang disetujui bisnis untuk dilihat pemohon, keamanan pencarian NIK/WA, dan sanitasi API tetap **unknown**.

**Klasifikasi:** daftar tindakan turunan status dan tracking publik **ada**; tenggat, tugas role/divisi, state workflow tugas, dan pemisahan payload publik/internal **perlu refactor/perlu baru**. Tes: `AmilTaskCenter.test.tsx`, `PublicApplicationTracking.test.tsx`; belum ada bukti API denial atau kebocoran dari response server.

## 5. Filter, agregasi, dan UI lintas-modul

| Modul | Keyword | Tanggal/minggu/bulan/tahun | Status/program/divisi/PIC | Paging/sort | Rekap |
|---|---|---|---|---|---|
| Mustahik | Search lokal nama/NIK/file/lokasi/program/asnaf | Tidak terlihat | Tahap + quick filter status | Tidak terlihat | Hitungan tahap dari daftar yang termuat |
| Program | Nama/kode/PIC subprogram | Tren bulanan seeded/adapter; filter rentang tidak terlihat | Status subprogram; pilar | Tidak terlihat | Nilai/penerima dan KPI program |
| Tugas | Nama/program/kecamatan | Tidak terlihat | Kategori status turunan | Tidak ada deadline sort | Hitungan kategori |
| Transaksi | Nama/no transaksi/wilayah | Tanggal hanya ditampilkan | Status | Tidak terlihat | Total nominal, jumlah selesai |
| Laporan | Judul/deskripsi/scope/periode/kategori | Periode via query; rincian opsi perlu kontrak API | Kategori/status laporan | Tidak terlihat | Total/siap ekspor |
| Dashboard | Selector wilayah dan pencarian kelurahan | Periode di-hardcode 30 hari | Breakdown program/asnaf dari data overview | Tidak berlaku | Overview, trend, peta, SLA |

Pola UI memakai Manrope/font-sans, dominan emerald/zinc/slate dan warna status, Tailwind responsive breakpoints (`sm`, `md`, `lg`, `xl`), focus-visible rings, hover/transition; `globals.css` menyediakan reduced-motion rules dan Leaflet transitions. Stage rail Mustahik horizontal-scroll lalu grid di desktop; queue/profile berganti di mobile. Ini bukti implementasi responsif berbasis CSS, bukan verifikasi visual aktual pada lebar 390px atau 1440px+. Pengujian screenshot/runtime tidak dilakukan, sehingga overflow, keyboard completeness, contrast, layout shift/jank pada konten data nyata **unknown**. Kartu tab/hover bukan bukti seluruh surface punya state aktif yang konsisten.

**Klasifikasi:** token/interaksi dasar **ada**; konsistensi filter dan kontrol periode/rekap lintas modul **perlu refactor**; filter server-side multi-kriteria/pagination agregat **perlu baru**; hasil visual ukuran target **unknown**.

## Matriks `route × role × aksi`

Role yang terlihat dari `CurrentUser` adalah `admin | penyaluran | surveyor | penerimaan | keuangan | sdm`, plus `level` staff/leader/admin dan division. `canAccessActor` juga menganggap role atau level admin sebagai administrator dan menormalisasi division penerimaan/penyaluran. Matriks berikut adalah batas **UI route** yang tampak dari `RequireAuth` pada source, bukan izin server/API. `langsung` berarti guard route saat direct URL, bukan sekadar item menu.

| Route | UI route langsung | Aksi UI terbukti | Server/API authorization / hasil endpoint |
|---|---|---|---|
| `/penyaluran` | layout: admin, penyaluran, surveyor, keuangan; child: admin, penyaluran, surveyor. Maka keuangan ditolak oleh child meski layout mengizinkan. | dashboard actions/filters; permintaan GET overview/map/transaksi | **unknown**; perlu cek permission masing-masing endpoint |
| `/penyaluran/mustahik` | hanya guard layout: admin, penyaluran, surveyor, keuangan | daftar/search/tahap, create/import (bukan keuangan), P0 workflow dan dokumen | **unknown** termasuk GET, mutation, download |
| `/penyaluran/program` | layout + child: admin, penyaluran | read program, create initiative | **unknown** untuk GET/POST/update/delete |
| `/penyaluran/peta` | layout + child: admin, penyaluran, surveyor | baca data peta dan seleksi wilayah | **unknown** untuk data endpoint |
| `/penyaluran/tugas` | layout + child: admin, penyaluran, surveyor | read mustahik + search/filter kategori; deep link ke mustahik | **unknown**; bukan endpoint task khusus |
| `/penyaluran/laporan` | layout + child: admin, penyaluran, surveyor | list/generate/export laporan | **unknown** untuk endpoint laporan |
| `/penyaluran/transaksi` | layout + child: admin, penyaluran, surveyor | read, search/status, deep link penerima | **unknown** untuk transaksi |
| `/penyaluran/audit` | layout + child admin saja | audit keputusan | **unknown**; UI route test langsung belum tampak |
| `/penyaluran/pengaturan` | layout + child admin/penyaluran/surveyor (lebih luas dari link menu admin-only) | master-data/team-access ops terlihat di workspace | **unknown**; selisih akses perlu keputusan/validasi |
| `/cek-pengajuan`, `/`, `/portal-mustahik`, `/pengajuan/*`, `/update-pengajuan` | tidak ditemukan RequireAuth di route yang diperiksa | tracking/pengajuan publik; API update berdasarkan kode registrasi | Endpoint publik harus membatasi payload dan pemohon; **unknown** |
| `/penerimaan/*` | layout admin/penerimaan | navigasi/fitur penerimaan | **unknown** |

Tes `RequireAuth.test.tsx` membuktikan guard client menolak direct-path mock role silang dan redirect unauthenticated; `PenyaluranTopNav.test.tsx` membuktikan link disembunyikan untuk keuangan/surveyor. Tidak satu pun membuktikan server/API denial. Matriks role × aksi API final perlu dikonfirmasi dengan policy dan endpoint di MKA-191, termasuk 401/403 untuk akses langsung dan objek di luar scope pengguna.

## Rekomendasi teknis modular dan urutan

1. **Konfirmasi kontrak dan kebijakan** (dependensi MKA-191): role/permission route-action-API; model agregat program, period/filter semantics; field case/profile; source/freshness; event history actor/time dan retensi; status publik yang aman; model task due date/owner/division; laporan usaha dan dokumen. Tanpa kontrak ini UI perlu menebak atau menampilkan angka ambigu.
2. **Rute/nav dan API adapters**: tetapkan landing `/penyaluran/data` atau ubah `/penyaluran/program` sebagai landing yang kompatibel; buat nav tiga item dan tautan sekunder Peta/Portal. Buat tipe/adapter konsolidasi kartu komparasi dan query filter dengan loading/error/empty/freshness eksplisit. Pertahankan route lama sebagai alias/deep-link.
3. **Mustahik**: pisahkan `MustahikDirectory` (sort/paging/filter server-side) dari `CaseWorkflowPanel`; tambahkan editor profil berbasis schema/validasi, modal konfirmasi dan histori immutable, komponen desil + tautan resmi, input histori kondisional bulan/tahun, serta DocumentList/DocumentEditor maksimal tiga file dengan metadata, replace/delete dan constraints server-backed. Pertahankan asesmen/MPZIS/PPD sebagai artefak historis, bukan edit in-place.
4. **Program & perkembangan penerima**: ringkasan global → detail program/penerima/status/asesmen/dokumentasi; komponen report usaha dengan baseline, frekuensi, foto, note amil, dan chart tren. Ganti seed live fallback dengan sumber yang diberi label dan error state agar angka demo tidak terkesan aktual.
5. **Task center + portal public DTO**: adapter task yang mengembalikan owner/divisi/due/status, view terfilter role dengan deadline sorting/overdue; API publik memakai allowlisted timeline/status DTO dan tes kontrak yang membuktikan note internal tidak pernah dikirim.
6. **Standardisasi & QA**: shared filter bar (keyword, range tanggal/week/month/year, status, program, division, PIC), date-range helper, aggregate period selector; uji responsive dan aksesibilitas pada data kosong/besar.

Estimasi jam tidak diberikan karena belum ada kepastian kontrak backend, keputusan URL/peran, volume data dan definisi metrik.

## Keputusan bisnis/UI terbuka

| Keputusan | Rekomendasi | Konsekuensi |
|---|---|---|
| Makna “Data Penyaluran” dan URL canonical | Satu landing komparasi global; alias route program lama | Tanpa definisi, menu baru hanya mengganti label tanpa pengalaman komparasi |
| Kategori/angka dan definisi nominal | Setujui kategori, jumlah unit, basis nominal (approved vs paid), status dan cut-off data per periode | Angka antar kartu/laporan bisa berbeda atau menyesatkan |
| Portal mustahik dalam tiga menu | Letakkan akses Peta dan Portal sebagai link sekunder/CTA di landing Data Penyaluran, pertahankan portal publik di `/` | Portal tracking tetap perlu discovery dan pemisahan audience |
| Admin vs Super Admin vs leader/staff | Tetapkan matriks aksi tersendiri; jangan menyamakan `admin` dengan semua hak tanpa policy | Route settings sekarang menerima lebih luas daripada nav, sementara istilah Super Admin tidak dimodelkan eksplisit |
| Riwayat pengajuan | Butuh bulan + tahun atau tahun saja? Apakah selain pengajuan BAZNAS? | Schema API dan validasi conditional berbeda |
| Dokumen Mustahik | Definisikan apakah 3 total atau 3 kategori; format, ukuran, replace/delete, siapa boleh menghapus, dan retensi | Batas keamanan/penyimpanan harus disepakati di server dan UI |
| Timeline publik | Setujui status/nama/deskripsi/alasan penolakan/tanggal yang dapat dilihat pemohon | Tanpa allowlist, privasi catatan internal tidak terbukti |
| Task due date dan rekap | Tentukan sumber tenggat, kalender zona waktu, owner/divisi, keterlambatan, serta agregat mingguan/bulanan/tahunan/keseluruhan | Ranking task dan laporan lintas periode belum bisa dibangun konsisten |

## Checklist QA untuk giliran implementasi

- Buka semua route melalui URL langsung: user tanpa sesi, setiap role/level/division, termasuk link lama dan `next` login; cocokkan dengan kebijakan server.
- Uji aksi API secara langsung untuk izin dan penolakan 401/403, termasuk pemalsuan ID/role, download dokumen, perubahan status, archive/restore, export dan endpoint admin. Verifikasi hasil di server, bukan hanya tombol/redirect.
- Pastikan paging/filter dan jumlah agregat tidak kehilangan/duplikasi data; nominal, status, periode, timezone dan sumber/freshness konsisten dengan API.
- Uji validasi create/edit, konfirmasi, error/retry, actor/time audit, riwayat assessment/approval/payment tidak berubah/hilang saat edit profil; uji replace/delete serta limit dokumen dan file invalid/oversize.
- Uji DTO portal publik untuk tracking valid/tidak valid dan semua state; assert catatan internal/field sensitif tidak berada di response, bukan hanya tidak dirender.
- Uji empty/loading/error/large data, keyboard/focus/reduced motion, serta screenshot/overflow pada viewport 390px dan desktop 1440px+.
- Jalankan tes komponen/adapter dan build setelah implementasi; audit ini tidak menjalankannya dan tidak melakukan aksi staging.

## Bukti tes yang sudah ada dan gap

Ada test untuk auth normalization/redirect dan beberapa direct-URL role silang (`frontend/components/auth/RequireAuth.test.tsx`), navigasi dan visibilitas menu (`PenyaluranTopNav.test.tsx`, `penyaluran-nav.test.ts`), Mustahik/P0/assessment/PPD, program, dashboard, task, laporan/transaksi, tracking publik. Bukti lebih lengkap untuk interaksi komponen dan state yang dimock daripada integrasi endpoint. Gap coverage utama: request API dengan cookie/token nyata dan permission matrix, URL langsung untuk seluruh child route/role, denial tiap action API, field-level profile editor, sort/pagination, due/overdue, payload tracking tanpa internal notes, agregasi periodik, serta visual viewport 390/1440 dengan data nyata.

## Command inspeksi dan keterbatasan

Command utama: `multica repo checkout https://github.com/agentivesolution/BAZNAS-ERP`; `git status --short --branch`; `rg --files frontend/app frontend/components frontend/lib/api`; `rg -n` untuk guard, API adapter, field, state, filters dan test; `sed -n` pada route, workspace, auth, API types/client dan test terkait. Tidak menjalankan backend/API call, browser, screenshot, test/build, staging, atau database inspection.

Path artefak: `docs/audit/frontend-audit-2026-11-08.md`.
