import { Metadata } from 'next';
import { ReportWorkspace } from '@/components/penerimaan/laporan/ReportWorkspace';
import { OperationalReportSummary } from '@/components/penyaluran/laporan/OperationalReportSummary';

export const metadata: Metadata = {
  title: 'Laporan & Ekspor Penerimaan ZIS | BAZNAS',
  description: 'Laporan agregasi, rekapitulasi penerimaan dana ZIS, dan ekspor dokumen resmi PDF/Excel.',
};

export default function PenerimaanLaporanPage() {
  return (
    <>
      <OperationalReportSummary defaultDivision="penerimaan" />
      <ReportWorkspace />
    </>
  );
}
