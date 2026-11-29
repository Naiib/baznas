import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DataPenyaluranWorkspace } from './DataPenyaluranWorkspace';

const { getPenyaluranTransactions } = vi.hoisted(() => ({ getPenyaluranTransactions: vi.fn() }));
vi.mock('@/lib/api/client', () => ({ api: { getPenyaluranTransactions } }));

describe('DataPenyaluranWorkspace', () => {
  beforeEach(() => {
    getPenyaluranTransactions.mockReset().mockResolvedValue({ success: true, data: [
      { id: 1, mustahik_id: 11, recipient_name: 'Siti Aminah', amount: 2500000, program: 'ZChicken', status: 'Penyaluran Selesai', disbursement_date: '2026-10-01', transaction_number: 'TX-1', kecamatan: 'Karawaci', purpose: 'Modal usaha' },
      { id: 2, mustahik_id: 11, recipient_name: 'Siti Aminah', amount: 500000, program: 'ZChicken', status: 'Diproses', created_at: '2026-10-10', transaction_number: 'TX-2', kecamatan: 'Karawaci' },
      { id: 3, mustahik_id: 12, recipient_name: 'Budi Santoso', amount: 1000000, program: 'ZMart', status: 'Penyaluran Selesai', created_at: '2026-09-10' },
    ] });
  });

  it('uses actual transactions, counts unique beneficiaries, and opens full details', async () => {
    render(<DataPenyaluranWorkspace />);
    expect(await screen.findByText('ZChicken')).toBeInTheDocument();
    expect(screen.getByText('Penerima unik').parentElement).toHaveTextContent('2');
    const card = screen.getByRole('button', { name: /ZChicken/ });
    fireEvent.click(card);
    await waitFor(() => expect(screen.getAllByText(/TX-1/).length).toBeGreaterThanOrEqual(1));
  });

  it('shows empty and error states without fabricating totals', async () => {
    getPenyaluranTransactions.mockResolvedValueOnce({ success: true, data: [] });
    const { unmount } = render(<DataPenyaluranWorkspace />);
    expect(await screen.findByText('Belum ada transaksi penyaluran')).toBeInTheDocument();
    unmount();
    getPenyaluranTransactions.mockRejectedValueOnce(new Error('Akses ditolak'));
    render(<DataPenyaluranWorkspace />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Akses ditolak');
  });
});
