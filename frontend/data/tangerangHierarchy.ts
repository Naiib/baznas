export interface RtDetail {
  rt: string;
  mustahikCount: number;
  totalBantuan: number;
  status: 'Tersalurkan' | 'Dalam Verifikasi' | 'Siap Salur';
  pilarUtama: string;
}

export interface RwDetail {
  rw: string;
  totalMustahik: number;
  totalBantuan: number;
  urgency: 'Tinggi' | 'Sedang' | 'Rendah';
  rts: RtDetail[];
}

export interface KelurahanData {
  name: string;
  totalMustahik: number;
  totalDisalurkan: number;
  topProgram: string;
  dominantAsnaf: 'Fakir' | 'Miskin' | 'Fisabilillah' | 'Gharimin' | 'Ibnu Sabil';
  urgency: 'Tinggi' | 'Sedang' | 'Rendah';
  rws: RwDetail[];
}

export interface KecamatanHierarchy {
  name: string;
  kelurahans: KelurahanData[];
}

function generateRwDetails(kelurahanName: string, rwCount: number, baseMustahik: number, baseBantuan: number): RwDetail[] {
  const pilars = ['Sehat', 'Peduli', 'Makmur', 'Cerdas', 'Takwa'];
  const rws: RwDetail[] = [];

  for (let i = 1; i <= rwCount; i++) {
    const rwNum = i < 10 ? `0${i}` : `${i}`;
    const rwMustahik = Math.max(12, Math.round((baseMustahik / rwCount) * (0.8 + ((i * 7) % 5) * 0.1)));
    const rwBantuan = Math.max(15_000_000, Math.round((baseBantuan / rwCount) * (0.85 + ((i * 11) % 4) * 0.1)));
    const rtCount = 4 + (i % 3);
    const rts: RtDetail[] = [];

    for (let j = 1; j <= rtCount; j++) {
      const rtNum = j < 10 ? `0${j}` : `${j}`;
      const rtMustahik = Math.max(3, Math.round(rwMustahik / rtCount));
      const rtBantuan = Math.round(rwBantuan / rtCount);
      const statuses: Array<'Tersalurkan' | 'Dalam Verifikasi' | 'Siap Salur'> = ['Tersalurkan', 'Dalam Verifikasi', 'Siap Salur'];
      const statusVal = statuses[(i + j) % 3] ?? 'Tersalurkan';
      const pilarVal = pilars[(i + j) % pilars.length] ?? 'Peduli';
      rts.push({
        rt: `RT ${rtNum}`,
        mustahikCount: rtMustahik,
        totalBantuan: rtBantuan,
        status: statusVal,
        pilarUtama: pilarVal,
      });
    }

    rws.push({
      rw: `RW ${rwNum}`,
      totalMustahik: rwMustahik,
      totalBantuan: rwBantuan,
      urgency: rwMustahik > 35 ? 'Tinggi' : rwMustahik > 20 ? 'Sedang' : 'Rendah',
      rts,
    });
  }

  return rws;
}

export const TANGERANG_HIERARCHY: Record<string, KecamatanHierarchy> = {
  Batuceper: {
    name: 'Batuceper',
    kelurahans: [
      { name: 'Batuceper', totalMustahik: 145, totalDisalurkan: 215_000_000, topProgram: 'Peduli', dominantAsnaf: 'Miskin', urgency: 'Tinggi', rws: generateRwDetails('Batuceper', 6, 145, 215_000_000) },
      { name: 'Batujaya', totalMustahik: 110, totalDisalurkan: 165_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Sedang', rws: generateRwDetails('Batujaya', 5, 110, 165_000_000) },
      { name: 'Batusari', totalMustahik: 135, totalDisalurkan: 198_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Tinggi', rws: generateRwDetails('Batusari', 7, 135, 198_000_000) },
      { name: 'Kebon Besar', totalMustahik: 125, totalDisalurkan: 185_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Kebon Besar', 5, 125, 185_000_000) },
      { name: 'Poris Gaga', totalMustahik: 160, totalDisalurkan: 240_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Tinggi', rws: generateRwDetails('Poris Gaga', 8, 160, 240_000_000) },
      { name: 'Poris Gaga Baru', totalMustahik: 95, totalDisalurkan: 142_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Poris Gaga Baru', 6, 95, 142_000_000) },
      { name: 'Poris Jaya', totalMustahik: 70, totalDisalurkan: 105_000_000, topProgram: 'Takwa', dominantAsnaf: 'Fisabilillah', urgency: 'Rendah', rws: generateRwDetails('Poris Jaya', 5, 70, 105_000_000) },
    ],
  },
  Benda: {
    name: 'Benda',
    kelurahans: [
      { name: 'Belendung', totalMustahik: 140, totalDisalurkan: 205_000_000, topProgram: 'Peduli', dominantAsnaf: 'Miskin', urgency: 'Tinggi', rws: generateRwDetails('Belendung', 8, 140, 205_000_000) },
      { name: 'Benda', totalMustahik: 135, totalDisalurkan: 195_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Benda', 7, 135, 195_000_000) },
      { name: 'Jurumudi', totalMustahik: 120, totalDisalurkan: 175_000_000, topProgram: 'Sehat', dominantAsnaf: 'Fakir', urgency: 'Sedang', rws: generateRwDetails('Jurumudi', 6, 120, 175_000_000) },
      { name: 'Jurumudi Baru', totalMustahik: 145, totalDisalurkan: 210_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Tinggi', rws: generateRwDetails('Jurumudi Baru', 8, 145, 210_000_000) },
      { name: 'Pajang', totalMustahik: 80, totalDisalurkan: 105_000_000, topProgram: 'Takwa', dominantAsnaf: 'Miskin', urgency: 'Rendah', rws: generateRwDetails('Pajang', 5, 80, 105_000_000) },
    ],
  },
  Cibodas: {
    name: 'Cibodas',
    kelurahans: [
      { name: 'Cibodas', totalMustahik: 190, totalDisalurkan: 310_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Tinggi', rws: generateRwDetails('Cibodas', 9, 190, 310_000_000) },
      { name: 'Cibodasari', totalMustahik: 280, totalDisalurkan: 460_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Tinggi', rws: generateRwDetails('Cibodasari', 14, 280, 460_000_000) },
      { name: 'Cibodas Baru', totalMustahik: 240, totalDisalurkan: 395_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Tinggi', rws: generateRwDetails('Cibodas Baru', 12, 240, 395_000_000) },
      { name: 'Jatiuwung (Cibodas)', totalMustahik: 120, totalDisalurkan: 198_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Sedang', rws: generateRwDetails('Jatiuwung', 6, 120, 198_000_000) },
      { name: 'Panunggangan Barat', totalMustahik: 140, totalDisalurkan: 230_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Panunggangan Barat', 7, 140, 230_000_000) },
      { name: 'Uwung Jaya', totalMustahik: 150, totalDisalurkan: 247_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Sedang', rws: generateRwDetails('Uwung Jaya', 11, 150, 247_000_000) },
    ],
  },
  Ciledug: {
    name: 'Ciledug',
    kelurahans: [
      { name: 'Paninggilan', totalMustahik: 185, totalDisalurkan: 290_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Tinggi', rws: generateRwDetails('Paninggilan', 11, 185, 290_000_000) },
      { name: 'Paninggilan Utara', totalMustahik: 210, totalDisalurkan: 330_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Tinggi', rws: generateRwDetails('Paninggilan Utara', 13, 210, 330_000_000) },
      { name: 'Parung Serab', totalMustahik: 140, totalDisalurkan: 215_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Parung Serab', 8, 140, 215_000_000) },
      { name: 'Sudimara Barat', totalMustahik: 175, totalDisalurkan: 270_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Tinggi', rws: generateRwDetails('Sudimara Barat', 10, 175, 270_000_000) },
      { name: 'Sudimara Jaya', totalMustahik: 165, totalDisalurkan: 255_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Sudimara Jaya', 9, 165, 255_000_000) },
      { name: 'Sudimara Selatan', totalMustahik: 200, totalDisalurkan: 310_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Tinggi', rws: generateRwDetails('Sudimara Selatan', 12, 200, 310_000_000) },
      { name: 'Sudimara Timur', totalMustahik: 155, totalDisalurkan: 240_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Sudimara Timur', 9, 155, 240_000_000) },
      { name: 'Tajur', totalMustahik: 120, totalDisalurkan: 190_000_000, topProgram: 'Takwa', dominantAsnaf: 'Fisabilillah', urgency: 'Sedang', rws: generateRwDetails('Tajur', 7, 120, 190_000_000) },
    ],
  },
  Cipondoh: {
    name: 'Cipondoh',
    kelurahans: [
      { name: 'Cipondoh', totalMustahik: 180, totalDisalurkan: 298_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Tinggi', rws: generateRwDetails('Cipondoh', 10, 180, 298_000_000) },
      { name: 'Cipondoh Indah', totalMustahik: 160, totalDisalurkan: 265_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Cipondoh Indah', 9, 160, 265_000_000) },
      { name: 'Cipondoh Makmur', totalMustahik: 145, totalDisalurkan: 240_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Cipondoh Makmur', 8, 145, 240_000_000) },
      { name: 'Gondrong', totalMustahik: 130, totalDisalurkan: 215_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Sedang', rws: generateRwDetails('Gondrong', 7, 130, 215_000_000) },
      { name: 'Kenanga', totalMustahik: 115, totalDisalurkan: 190_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Sedang', rws: generateRwDetails('Kenanga', 6, 115, 190_000_000) },
      { name: 'Ketapang', totalMustahik: 135, totalDisalurkan: 225_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Ketapang', 7, 135, 225_000_000) },
      { name: 'Petir', totalMustahik: 170, totalDisalurkan: 280_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Tinggi', rws: generateRwDetails('Petir', 9, 170, 280_000_000) },
      { name: 'Poris Plawad', totalMustahik: 155, totalDisalurkan: 255_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Poris Plawad', 8, 155, 255_000_000) },
      { name: 'Poris Plawad Indah', totalMustahik: 165, totalDisalurkan: 275_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Tinggi', rws: generateRwDetails('Poris Plawad Indah', 9, 165, 275_000_000) },
      { name: 'Poris Plawad Utara', totalMustahik: 125, totalDisalurkan: 207_000_000, topProgram: 'Takwa', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Poris Plawad Utara', 7, 125, 207_000_000) },
    ],
  },
  Jatiuwung: {
    name: 'Jatiuwung',
    kelurahans: [
      { name: 'Alam Jaya', totalMustahik: 155, totalDisalurkan: 230_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Tinggi', rws: generateRwDetails('Alam Jaya', 8, 155, 230_000_000) },
      { name: 'Gandasari', totalMustahik: 120, totalDisalurkan: 175_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Sedang', rws: generateRwDetails('Gandasari', 6, 120, 175_000_000) },
      { name: 'Jatake', totalMustahik: 140, totalDisalurkan: 210_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Jatake', 7, 140, 210_000_000) },
      { name: 'Keroncong', totalMustahik: 115, totalDisalurkan: 170_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Sedang', rws: generateRwDetails('Keroncong', 6, 115, 170_000_000) },
      { name: 'Manis Jaya', totalMustahik: 110, totalDisalurkan: 165_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Manis Jaya', 6, 110, 165_000_000) },
      { name: 'Pasir Jaya', totalMustahik: 140, totalDisalurkan: 200_000_000, topProgram: 'Takwa', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Pasir Jaya', 7, 140, 200_000_000) },
    ],
  },
  Karangtengah: {
    name: 'Karangtengah',
    kelurahans: [
      { name: 'Karang Mulya', totalMustahik: 120, totalDisalurkan: 185_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Sedang', rws: generateRwDetails('Karang Mulya', 6, 120, 185_000_000) },
      { name: 'Karangtengah', totalMustahik: 185, totalDisalurkan: 285_000_000, topProgram: 'Peduli', dominantAsnaf: 'Miskin', urgency: 'Tinggi', rws: generateRwDetails('Karangtengah', 10, 185, 285_000_000) },
      { name: 'Karang Timur', totalMustahik: 150, totalDisalurkan: 230_000_000, topProgram: 'Sehat', dominantAsnaf: 'Fakir', urgency: 'Sedang', rws: generateRwDetails('Karang Timur', 8, 150, 230_000_000) },
      { name: 'Parung Jaya', totalMustahik: 95, totalDisalurkan: 148_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Parung Jaya', 5, 95, 148_000_000) },
      { name: 'Pedurenan', totalMustahik: 165, totalDisalurkan: 255_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Tinggi', rws: generateRwDetails('Pedurenan', 9, 165, 255_000_000) },
      { name: 'Pondok Bahar', totalMustahik: 115, totalDisalurkan: 177_000_000, topProgram: 'Peduli', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Pondok Bahar', 7, 115, 177_000_000) },
      { name: 'Pondok Pucung', totalMustahik: 90, totalDisalurkan: 140_000_000, topProgram: 'Takwa', dominantAsnaf: 'Fakir', urgency: 'Rendah', rws: generateRwDetails('Pondok Pucung', 6, 90, 140_000_000) },
    ],
  },
  Karawaci: {
    name: 'Karawaci',
    kelurahans: [
      { name: 'Bojong Jaya', totalMustahik: 95, totalDisalurkan: 145_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Bojong Jaya', 6, 95, 145_000_000) },
      { name: 'Bugel', totalMustahik: 110, totalDisalurkan: 168_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Sedang', rws: generateRwDetails('Bugel', 7, 110, 168_000_000) },
      { name: 'Cimone', totalMustahik: 130, totalDisalurkan: 200_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Tinggi', rws: generateRwDetails('Cimone', 8, 130, 200_000_000) },
      { name: 'Cimone Jaya', totalMustahik: 115, totalDisalurkan: 175_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Sedang', rws: generateRwDetails('Cimone Jaya', 7, 115, 175_000_000) },
      { name: 'Gerendeng', totalMustahik: 85, totalDisalurkan: 130_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Gerendeng', 6, 85, 130_000_000) },
      { name: 'Karawaci', totalMustahik: 125, totalDisalurkan: 195_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Tinggi', rws: generateRwDetails('Karawaci', 8, 125, 195_000_000) },
      { name: 'Karawaci Baru', totalMustahik: 140, totalDisalurkan: 215_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Tinggi', rws: generateRwDetails('Karawaci Baru', 9, 140, 215_000_000) },
      { name: 'Koang Jaya', totalMustahik: 70, totalDisalurkan: 108_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Rendah', rws: generateRwDetails('Koang Jaya', 5, 70, 108_000_000) },
      { name: 'Margasari', totalMustahik: 105, totalDisalurkan: 160_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Margasari', 7, 105, 160_000_000) },
      { name: 'Nambo Jaya', totalMustahik: 85, totalDisalurkan: 130_000_000, topProgram: 'Takwa', dominantAsnaf: 'Fakir', urgency: 'Sedang', rws: generateRwDetails('Nambo Jaya', 6, 85, 130_000_000) },
      { name: 'Nusa Jaya', totalMustahik: 95, totalDisalurkan: 145_000_000, topProgram: 'Peduli', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Nusa Jaya', 7, 95, 145_000_000) },
      { name: 'Pabuaran', totalMustahik: 90, totalDisalurkan: 138_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Sedang', rws: generateRwDetails('Pabuaran', 6, 90, 138_000_000) },
      { name: 'Pabuaran Tumpeng', totalMustahik: 100, totalDisalurkan: 154_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Pabuaran Tumpeng', 7, 100, 154_000_000) },
      { name: 'Pasar Baru', totalMustahik: 80, totalDisalurkan: 122_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Rendah', rws: generateRwDetails('Pasar Baru', 6, 80, 122_000_000) },
      { name: 'Sukajadi', totalMustahik: 85, totalDisalurkan: 130_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Sukajadi', 6, 85, 130_000_000) },
      { name: 'Sumur Pacing', totalMustahik: 65, totalDisalurkan: 98_000_000, topProgram: 'Takwa', dominantAsnaf: 'Fisabilillah', urgency: 'Rendah', rws: generateRwDetails('Sumur Pacing', 5, 65, 98_000_000) },
    ],
  },
  Larangan: {
    name: 'Larangan',
    kelurahans: [
      { name: 'Cipadu', totalMustahik: 120, totalDisalurkan: 180_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Cipadu', 8, 120, 180_000_000) },
      { name: 'Cipadu Jaya', totalMustahik: 105, totalDisalurkan: 158_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Sedang', rws: generateRwDetails('Cipadu Jaya', 7, 105, 158_000_000) },
      { name: 'Gaga', totalMustahik: 95, totalDisalurkan: 142_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Gaga', 6, 95, 142_000_000) },
      { name: 'Kreo', totalMustahik: 130, totalDisalurkan: 195_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Tinggi', rws: generateRwDetails('Kreo', 8, 130, 195_000_000) },
      { name: 'Kreo Selatan', totalMustahik: 110, totalDisalurkan: 165_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Sedang', rws: generateRwDetails('Kreo Selatan', 7, 110, 165_000_000) },
      { name: 'Larangan Indah', totalMustahik: 135, totalDisalurkan: 202_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Tinggi', rws: generateRwDetails('Larangan Indah', 9, 135, 202_000_000) },
      { name: 'Larangan Selatan', totalMustahik: 125, totalDisalurkan: 188_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Larangan Selatan', 8, 125, 188_000_000) },
      { name: 'Larangan Utara', totalMustahik: 145, totalDisalurkan: 218_000_000, topProgram: 'Takwa', dominantAsnaf: 'Fisabilillah', urgency: 'Tinggi', rws: generateRwDetails('Larangan Utara', 10, 145, 218_000_000) },
    ],
  },
  Neglasari: {
    name: 'Neglasari',
    kelurahans: [
      { name: 'Karang Anyar', totalMustahik: 145, totalDisalurkan: 210_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Tinggi', rws: generateRwDetails('Karang Anyar', 7, 145, 210_000_000) },
      { name: 'Karangsari', totalMustahik: 165, totalDisalurkan: 240_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Tinggi', rws: generateRwDetails('Karangsari', 8, 165, 240_000_000) },
      { name: 'Kedaung Baru', totalMustahik: 120, totalDisalurkan: 175_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Sedang', rws: generateRwDetails('Kedaung Baru', 6, 120, 175_000_000) },
      { name: 'Kedaung Wetan', totalMustahik: 150, totalDisalurkan: 218_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Tinggi', rws: generateRwDetails('Kedaung Wetan', 7, 150, 218_000_000) },
      { name: 'Mekarsari', totalMustahik: 125, totalDisalurkan: 182_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Sedang', rws: generateRwDetails('Mekarsari', 6, 125, 182_000_000) },
      { name: 'Neglasari', totalMustahik: 175, totalDisalurkan: 255_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Tinggi', rws: generateRwDetails('Neglasari', 8, 175, 255_000_000) },
      { name: 'Selapajang Jaya', totalMustahik: 125, totalDisalurkan: 182_000_000, topProgram: 'Takwa', dominantAsnaf: 'Fisabilillah', urgency: 'Sedang', rws: generateRwDetails('Selapajang Jaya', 6, 125, 182_000_000) },
    ],
  },
  Periuk: {
    name: 'Periuk',
    kelurahans: [
      { name: 'Gebang Raya', totalMustahik: 250, totalDisalurkan: 368_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Tinggi', rws: generateRwDetails('Gebang Raya', 14, 250, 368_000_000) },
      { name: 'Gembor', totalMustahik: 180, totalDisalurkan: 265_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Tinggi', rws: generateRwDetails('Gembor', 10, 180, 265_000_000) },
      { name: 'Periuk', totalMustahik: 165, totalDisalurkan: 242_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Tinggi', rws: generateRwDetails('Periuk', 9, 165, 242_000_000) },
      { name: 'Periuk Jaya', totalMustahik: 145, totalDisalurkan: 215_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Periuk Jaya', 8, 145, 215_000_000) },
      { name: 'Sangiang Jaya', totalMustahik: 205, totalDisalurkan: 302_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Tinggi', rws: generateRwDetails('Sangiang Jaya', 11, 205, 302_000_000) },
    ],
  },
  Pinang: {
    name: 'Pinang',
    kelurahans: [
      { name: 'Cipete', totalMustahik: 85, totalDisalurkan: 130_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Cipete', 6, 85, 130_000_000) },
      { name: 'Kunciran', totalMustahik: 155, totalDisalurkan: 240_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Tinggi', rws: generateRwDetails('Kunciran', 11, 155, 240_000_000) },
      { name: 'Kunciran Indah', totalMustahik: 170, totalDisalurkan: 260_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Tinggi', rws: generateRwDetails('Kunciran Indah', 12, 170, 260_000_000) },
      { name: 'Kunciran Jaya', totalMustahik: 90, totalDisalurkan: 138_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Sedang', rws: generateRwDetails('Kunciran Jaya', 6, 90, 138_000_000) },
      { name: 'Nerogtog', totalMustahik: 105, totalDisalurkan: 162_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Nerogtog', 7, 105, 162_000_000) },
      { name: 'Pakujan', totalMustahik: 85, totalDisalurkan: 130_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Sedang', rws: generateRwDetails('Pakujan', 6, 85, 130_000_000) },
      { name: 'Panunggangan', totalMustahik: 115, totalDisalurkan: 178_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Panunggangan', 8, 115, 178_000_000) },
      { name: 'Panunggangan Timur', totalMustahik: 100, totalDisalurkan: 155_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Sedang', rws: generateRwDetails('Panunggangan Timur', 7, 100, 155_000_000) },
      { name: 'Panunggangan Utara', totalMustahik: 110, totalDisalurkan: 170_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Panunggangan Utara', 8, 110, 170_000_000) },
      { name: 'Pinang', totalMustahik: 105, totalDisalurkan: 162_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Sedang', rws: generateRwDetails('Pinang', 7, 105, 162_000_000) },
      { name: 'Sudimara Pinang', totalMustahik: 90, totalDisalurkan: 139_000_000, topProgram: 'Takwa', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Sudimara Pinang', 6, 90, 139_000_000) },
    ],
  },
  Tangerang: {
    name: 'Tangerang',
    kelurahans: [
      { name: 'Babakan', totalMustahik: 130, totalDisalurkan: 205_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Babakan', 7, 130, 205_000_000) },
      { name: 'Buaran Indah', totalMustahik: 155, totalDisalurkan: 245_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Tinggi', rws: generateRwDetails('Buaran Indah', 8, 155, 245_000_000) },
      { name: 'Cikokol', totalMustahik: 195, totalDisalurkan: 308_000_000, topProgram: 'Makmur', dominantAsnaf: 'Miskin', urgency: 'Tinggi', rws: generateRwDetails('Cikokol', 10, 195, 308_000_000) },
      { name: 'Kelapa Indah', totalMustahik: 140, totalDisalurkan: 220_000_000, topProgram: 'Cerdas', dominantAsnaf: 'Fisabilillah', urgency: 'Sedang', rws: generateRwDetails('Kelapa Indah', 7, 140, 220_000_000) },
      { name: 'Suka Asih', totalMustahik: 95, totalDisalurkan: 150_000_000, topProgram: 'Sehat', dominantAsnaf: 'Miskin', urgency: 'Sedang', rws: generateRwDetails('Suka Asih', 5, 95, 150_000_000) },
      { name: 'Sukarasa', totalMustahik: 110, totalDisalurkan: 172_000_000, topProgram: 'Takwa', dominantAsnaf: 'Fisabilillah', urgency: 'Sedang', rws: generateRwDetails('Sukarasa', 6, 110, 172_000_000) },
      { name: 'Sukasari', totalMustahik: 145, totalDisalurkan: 228_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Tinggi', rws: generateRwDetails('Sukasari', 7, 145, 228_000_000) },
      { name: 'Tanah Tinggi', totalMustahik: 180, totalDisalurkan: 284_000_000, topProgram: 'Peduli', dominantAsnaf: 'Fakir', urgency: 'Tinggi', rws: generateRwDetails('Tanah Tinggi', 9, 180, 284_000_000) },
    ],
  },
};

export function getKecamatanHierarchy(kecamatanName: string): KecamatanHierarchy | null {
  const normalized = kecamatanName.trim().toLowerCase();
  for (const key of Object.keys(TANGERANG_HIERARCHY)) {
    if (key.toLowerCase() === normalized) {
      return TANGERANG_HIERARCHY[key] ?? null;
    }
  }
  return null;
}

export function getAllKecamatanNames(): string[] {
  return Object.keys(TANGERANG_HIERARCHY);
}
