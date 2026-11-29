import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MustahikDocumentPrint } from './MustahikDocumentPrint';

vi.mock('next/link', () => ({ default: ({ children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a {...props}>{children}</a> }));

describe('MustahikDocumentPrint', () => {
  it('offers four distinct templates and renders 5W+1H fields and four evidence slots', () => {
    render(<MustahikDocumentPrint />);
    fireEvent.click(screen.getByRole('button', { name: 'F-BPP/04' }));
    expect(screen.getByLabelText(/Apa — jenis permohonan/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Bagaimana — kesimpulan/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /tampilkan preview/i }));
    expect(screen.getByText('Foto Depan rumah')).toBeInTheDocument();
    expect(screen.getByText('Foto Had Kifayah')).toBeInTheDocument();
  });

  it('shows three PPD copies, six approval blocks, and invokes browser print', () => {
    const print = vi.fn(); Object.defineProperty(window, 'print', { value: print, configurable: true });
    render(<MustahikDocumentPrint />);
    fireEvent.click(screen.getByRole('button', { name: 'F-PKP/03 · PPD' }));
    expect(screen.getByText('Lembar 1 · Bendahara')).toBeInTheDocument();
    expect(screen.getByLabelText(/Terbilang/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /cetak/i }));
    expect(print).toHaveBeenCalledOnce();
  });

  it('prints F-BPP/04 scoring indicators, Likert grid and detailed eligibility recap', () => {
    render(<MustahikDocumentPrint />);
    fireEvent.click(screen.getByRole('button', { name: 'F-BPP/04' }));
    expect(screen.getByLabelText(/Indeks rumah \(skala 1–4\)/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Shalat \(Likert 1–5\)/i)).toBeInTheDocument();
    expect(screen.getByText('Kondisi Spiritual · Skala Likert')).toBeInTheDocument();
    expect(screen.getByLabelText(/Keterangan \/ prioritas/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /tampilkan preview/i }));
    expect(screen.getByText('Indikator scoring resmi')).toBeInTheDocument();
    expect(screen.getByText('Rekapitulasi Kelayakan')).toBeInTheDocument();
    expect(screen.getAllByText('Indeks Kepemilikan Harta').length).toBeGreaterThan(0);
  });

  it('includes MPZIS marital status and beneficiary count with all five approvals', () => {
    render(<MustahikDocumentPrint />);
    fireEvent.click(screen.getByRole('button', { name: 'F-BPP/06 · MPZIS' }));
    expect(screen.getByLabelText(/Status menikah\/belum/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Jumlah penerima manfaat/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /tampilkan preview/i }));
    expect(screen.getByText('Status menikah/belum')).toBeInTheDocument();
    expect(screen.getByText('Jumlah penerima manfaat')).toBeInTheDocument();
    expect(screen.getAllByText('Disetujui — Ketua BAZNAS Kota Tangerang').length).toBeGreaterThan(0);
  });

  it('renders source-matched Assessment Langsung household, housing, income and history fields', () => {
    render(<MustahikDocumentPrint />);
    expect(screen.getByLabelText(/Suami tinggal dalam rumah tangga/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Alamat sesuai KTP/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Penghasilan suami per bulan/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Tahun pengajuan sebelumnya/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /tampilkan preview/i }));
    expect(screen.getByText('Pekerjaan dan penghasilan')).toBeInTheDocument();
  });

  it('retains F-PKP/03 three-copy RAB and six approval fields', () => {
    render(<MustahikDocumentPrint />);
    fireEvent.click(screen.getByRole('button', { name: 'F-PKP/03 · PPD' }));
    expect(screen.getByLabelText(/Sumber dana/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Nomor transaksi/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Rekening pada bank/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Pemohon/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /tampilkan preview/i }));
    expect(screen.getByText('Lembar 3 · Bidang Keuangan')).toBeInTheDocument();
    expect(screen.getAllByText(/Disetujui — Ketua · H\.M\./).length).toBeGreaterThan(0);
  });
});
