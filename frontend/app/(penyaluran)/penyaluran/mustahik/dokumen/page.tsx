import { MustahikDocumentPrint } from '@/components/penyaluran/mustahik/MustahikDocumentPrint';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Dokumen Mustahik | Penyaluran BAZNAS' };

export default function MustahikDocumentPage() {
  return <MustahikDocumentPrint />;
}
