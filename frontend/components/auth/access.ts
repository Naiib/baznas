export type AccessActor = {
  role?: string | null;
  level?: string | null;
  division?: string | null;
};

export type NormalizedAccessActor = AccessActor & {
  role: string;
  level: string;
  division: string;
  isAdmin: boolean;
  isLeader: boolean;
  isPimpinan: boolean;
  isAudit: boolean;
  isKeuangan: boolean;
  isPenerimaan: boolean;
  isPenyaluran: boolean;
};

function normalize(value: unknown): string {
  return String(value || '').trim().toLowerCase();
}

/** Keep UI authorization semantics aligned with server/access-policy.js. */
export function normalizeAccessActor(user: AccessActor | null | undefined): NormalizedAccessActor {
  const role = normalize(user?.role);
  const level = normalize(user?.level);
  const division = normalize(user?.division);
  const isAdmin = role === 'admin' || level === 'admin' || level === 'super_admin';
  const isPimpinan = role === 'pimpinan' || level === 'pimpinan';
  const isAudit = role === 'audit' || level === 'audit';
  const isLeader = isAdmin || level === 'leader' || level === 'manager' || isPimpinan;
  const isKeuangan = role === 'keuangan' || division.includes('keuangan') || division.includes('pkp') || division.includes('finance');
  const isPenerimaan = role === 'penerimaan' || division.includes('penerimaan') || division.includes('pengumpulan');
  const isPenyaluran = role === 'penyaluran' || division.includes('penyaluran') || division.includes('pendistribusian');
  return {
    ...(user || {}),
    role,
    level,
    division,
    isAdmin,
    isLeader,
    isPimpinan,
    isAudit,
    isKeuangan,
    isPenerimaan,
    isPenyaluran,
  };
}

export function canAccessActor(user: AccessActor | null | undefined, allowedRoles: string[] = []): boolean {
  const actor = normalizeAccessActor(user);
  const allowed = allowedRoles.map(normalize);
  if (actor.isAdmin) return true;
  if (allowed.includes(actor.role) || allowed.includes(actor.level)) return true;
  if (allowed.includes('penerimaan') && actor.isPenerimaan) return true;
  if (allowed.includes('penyaluran') && actor.isPenyaluran) return true;
  if (allowed.includes('keuangan') && actor.isKeuangan) return true;
  if (allowed.includes('pimpinan') && actor.isPimpinan) return true;
  if (allowed.includes('audit') && actor.isAudit) return true;
  return false;
}

export function getAccountLevelLabel(level?: string | null, role?: string | null): string {
  const normLevel = String(level || '').toLowerCase().trim();
  const normRole = String(role || '').toLowerCase().trim();
  if (normLevel === 'super_admin' || (normRole === 'admin' && (normLevel === 'admin' || !normLevel))) return 'Level 6 · Super Admin';
  if (normLevel === 'pimpinan' || normRole === 'pimpinan') return 'Level 5 · Pimpinan';
  if (normLevel === 'audit' || normRole === 'audit') return 'Level 4 · Audit (SPI)';
  if (normLevel === 'pelaksana' || normLevel === 'executor' || normRole === 'surveyor') return 'Level 4 · Pelaksana (Surveyor)';
  if (normLevel === 'manager' || normLevel === 'leader' || (['penyaluran', 'penerimaan', 'keuangan'].includes(normRole) && normLevel === 'leader')) return 'Level 3 · Manager';
  if (normLevel === 'pic') return 'Level 2 · PIC';
  return 'Level 1 · Staff';
}

export type AccountLevelDetails = {
  levelNumber: number;
  levelCode: string;
  badgeLabel: string;
  roleTitle: string;
  divisionLabel: string;
  description: string;
  badgeColors: {
    bg: string;
    text: string;
    border: string;
    accent: string;
  };
  powers: string[];
  limitations: string[];
};

export function getAccountLevelDetails(
  level?: string | null,
  role?: string | null,
  division?: string | null
): AccountLevelDetails {
  const normLevel = String(level || '').toLowerCase().trim();
  const normRole = String(role || '').toLowerCase().trim();

  // Super Admin (Level 6)
  if (normLevel === 'super_admin' || (normRole === 'admin' && (normLevel === 'admin' || !normLevel))) {
    return {
      levelNumber: 6,
      levelCode: 'super_admin',
      badgeLabel: 'Level 6 · Super Admin',
      roleTitle: 'Super Administrator SIM BAZNAS',
      divisionLabel: division || 'Teknologi Informasi & Tata Kelola',
      description: 'Pemegang kewenangan sistem penuh lintas divisi, manajemen akun & hak akses amil, konfigurasi RKAT & COA, dan inspeksi audit trail break-glass.',
      badgeColors: {
        bg: 'bg-emerald-50',
        text: 'text-emerald-900',
        border: 'border-emerald-300',
        accent: 'bg-emerald-700',
      },
      powers: [
        'Akses penuh lintas 3 divisi (Penerimaan, Penyaluran, Keuangan)',
        'Manajemen Akun Pengguna & Matriks Hak Akses (6 Tingkatan)',
        'Pengelolaan Master Akun RKAT & Pemetaan Relasi COA PKP',
        'Audit logging break-glass & monitoring stabilitas sistem',
      ],
      limitations: [
        'Akses darurat data pribadi (PII) wajib mencantumkan alasan tertulis di audit log',
      ],
    };
  }

  // Pimpinan (Level 5)
  if (normLevel === 'pimpinan' || normRole === 'pimpinan') {
    return {
      levelNumber: 5,
      levelCode: 'pimpinan',
      badgeLabel: 'Level 5 · Pimpinan',
      roleTitle: 'Pimpinan Eksekutif BAZNAS Kota Tangerang',
      divisionLabel: division || 'Pimpinan & Badan Pengurus',
      description: 'Akses informasi strategis eksekutif, pemantauan realisasi 5 pilar program, laporan keuangan makro, dengan perlindungan data pribadi (PII masking).',
      badgeColors: {
        bg: 'bg-indigo-50',
        text: 'text-indigo-900',
        border: 'border-indigo-300',
        accent: 'bg-indigo-700',
      },
      powers: [
        'Dashboard Eksekutif Lintas Divisi (Penerimaan, Penyaluran, Keuangan)',
        'Pemantauan performa program 5 pilar & realisasi pagu RKAT',
        'Akses laporan strategis periodik (mingguan, bulanan, tahunan)',
        'Pengesahan substantif rekomendasi permohonan tingkat pimpinan',
      ],
      limitations: [
        'Data identitas pribadi (NIK & Telepon) termasking secara default demi regulasi PDP',
        'Tidak menangani input teknis operasional langsung',
      ],
    };
  }

  // Level 4: Audit (SPI)
  if (normLevel === 'audit' || normRole === 'audit') {
    return {
      levelNumber: 4,
      levelCode: 'audit',
      badgeLabel: 'Level 4 · Audit (SPI)',
      roleTitle: 'Satuan Pengawas Internal (SPI)',
      divisionLabel: division || 'Divisi Pengawasan Internal & Audit',
      description: 'Pemeriksaan kepatuhan syariah & regulasi, review bukti transaksi lintas divisi, pemantauan LPJ, dan inspeksi riwayat audit log (read-only).',
      badgeColors: {
        bg: 'bg-slate-100',
        text: 'text-slate-900',
        border: 'border-slate-300',
        accent: 'bg-slate-700',
      },
      powers: [
        'Inspeksi Jurnal Audit Log (riwayat perubahan, waktu, pelaku)',
        'Akses periksa data transaksi Penerimaan, Penyaluran, dan Keuangan',
        'Review dokumen LPJ, berkas PPD, dan verifikasi kepatuhan SOP',
        'Pengunduhan laporan audit kepatuhan',
      ],
      limitations: [
        'Kewenangan murni READ-ONLY (dilarang melakukan mutasi data, persetujuan operasional, atau eksekusi pencairan kas)',
      ],
    };
  }

  // Level 4: Pelaksana (Surveyor / Lapangan)
  if (normLevel === 'pelaksana' || normLevel === 'executor' || normRole === 'surveyor') {
    return {
      levelNumber: 4,
      levelCode: 'pelaksana',
      badgeLabel: 'Level 4 · Pelaksana (Surveyor)',
      roleTitle: 'Pelaksana Pendistribusian & Asesmen Lapangan',
      divisionLabel: division || 'Tim Asesmen & Survey Lapangan',
      description: 'Pelaksanaan survei langsung (5W+1H), kalkulasi Indeks Had Kifayah (F-BPP/04), pengunggahan 4 slot foto bukti, serta eksekusi bantuan lapangan.',
      badgeColors: {
        bg: 'bg-amber-50',
        text: 'text-amber-900',
        border: 'border-amber-300',
        accent: 'bg-amber-600',
      },
      powers: [
        'Pengisian formulir asesmen langsung & F-BPP/04 (5W+1H)',
        'Kalkulasi skor Had Kifayah (Indeks Rumah, Harta, Pendapatan)',
        'Unggah 4 foto hasil survei (depan, dalam, wawancara, kifayah)',
        'Pelaporan pemantauan usaha mustahik (ZChicken, ZMart)',
      ],
      limitations: [
        'Tidak berwenang menyetujui keputusan final MPZIS atau mencairkan dana PPD',
      ],
    };
  }

  // Level 3: Manager
  if (normLevel === 'manager' || normLevel === 'leader') {
    return {
      levelNumber: 3,
      levelCode: 'manager',
      badgeLabel: 'Level 3 · Manager',
      roleTitle: 'Manager Divisi / Kepala Bidang',
      divisionLabel: division || 'Manajemen Bidang',
      description: 'Pengelolaan operasional divisi, pengesahan berjenjang memorandum (MPZIS), otorisasi alokasi dana, dan persetujuan pencairan PPD.',
      badgeColors: {
        bg: 'bg-purple-50',
        text: 'text-purple-900',
        border: 'border-purple-300',
        accent: 'bg-purple-700',
      },
      powers: [
        'Persetujuan berjenjang permohonan & rekomendasi asnaf (MPZIS)',
        'Otorisasi komitmen dana & persetujuan pembayaran PPD',
        'Pengesahan penutupan batch rekonsiliasi (Penerimaan)',
        'Monitoring dashboard beban kerja & penugasan staf divisi',
      ],
      limitations: [
        'Kewenangan approval terbatas pada divisi yang dipimpin',
        'Tidak dapat menyetujui rekomendasi yang dipersiapkan oleh diri sendiri (dual control)',
      ],
    };
  }

  // Level 2: PIC
  if (normLevel === 'pic') {
    return {
      levelNumber: 2,
      levelCode: 'pic',
      badgeLabel: 'Level 2 · PIC',
      roleTitle: 'Person In Charge (PIC)',
      divisionLabel: division || 'Koordinator Operasional Divisi',
      description: 'Pemeriksaan berkas permohonan, koordinasi penugasan staf lapangan, verifikasi kelengkapan RAB/PPD, dan rekonsiliasi teknis.',
      badgeColors: {
        bg: 'bg-cyan-50',
        text: 'text-cyan-900',
        border: 'border-cyan-300',
        accent: 'bg-cyan-700',
      },
      powers: [
        'Pemeriksaan kelengkapan berkas & verifikasi data mustahik',
        'Koordinasi penugasan amil & pemantauan tenggat tugas (SLA)',
        'Pemeriksaan berkas pencairan dana PPD sebelum ke Manager',
        'Pencocokan mutasi bank & rekonsiliasi penerimaan ZIS',
      ],
      limitations: [
        'Verifikasi awal; persetujuan final memerlukan otorisasi Manager/Pimpinan',
      ],
    };
  }

  // Level 1: Staff (Default)
  return {
    levelNumber: 1,
    levelCode: 'staff',
    badgeLabel: 'Level 1 · Staff',
    roleTitle: 'Staff Operasional Divisi',
    divisionLabel: division || 'Operasional Amil',
    description: 'Perekaman data operasional harian, pendaftaran mustahik & muzakki, unggah berkas pengajuan, serta eksekusi tugas penugasan.',
    badgeColors: {
      bg: 'bg-blue-50',
      text: 'text-blue-900',
      border: 'border-blue-300',
      accent: 'bg-blue-700',
    },
    powers: [
      'Input data permohonan mustahik baru & unggah hingga 3 berkas',
      'Perekaman transaksi penerimaan ZIS & pencetakan bukti setor (BSZ)',
      'Pengelolaan draft pengajuan & input tugas operasional',
      'Pembaruan data profil mustahik dengan pencatatan histori perubahan',
    ],
    limitations: [
      'Data hanya dalam lingkup tugas yang ditugaskan (assigned cases)',
      'Tidak memiliki akses persetujuan atau modifikasi pengaturan sistem',
    ],
  };
}
