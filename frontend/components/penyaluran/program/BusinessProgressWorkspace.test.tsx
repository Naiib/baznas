import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BusinessProgressWorkspace } from './BusinessProgressWorkspace';

const { getMustahikList, getBusinessHistory, createBusinessProfile, createBusinessReport, uploadBusinessReportFile, transitionBusinessReport } = vi.hoisted(() => ({
  getMustahikList: vi.fn(), getBusinessHistory: vi.fn(), createBusinessProfile: vi.fn(), createBusinessReport: vi.fn(), uploadBusinessReportFile: vi.fn(), transitionBusinessReport: vi.fn(),
}));
vi.mock('@/lib/api/client', () => ({ api: { getMustahikList, getBusinessHistory, createBusinessProfile, createBusinessReport, uploadBusinessReportFile, transitionBusinessReport } }));

describe('BusinessProgressWorkspace', () => {
  beforeEach(() => {
    getMustahikList.mockReset().mockResolvedValue({ success: true, data: [{ id: 8, name: 'Siti Aminah', program: 'ZChicken' }] });
    getBusinessHistory.mockReset().mockResolvedValueOnce({ success: true, data: [] }).mockResolvedValue({ success: true, data: [{ id: 41, mustahik_id: 8, baseline_turnover: 1500000, business_type: 'Warung makanan', program: 'ZChicken', reports: [] }] });
    createBusinessProfile.mockReset().mockResolvedValue({ success: true, data: { id: 41 } });
    createBusinessReport.mockReset().mockResolvedValue({ success: true, data: { id: 52 } });
    uploadBusinessReportFile.mockReset().mockResolvedValue({ success: true, data: {} });
    transitionBusinessReport.mockReset().mockResolvedValue({ success: true, data: {} });
  });

  it('validates the business baseline and prevents invalid monitoring uploads', async () => {
    render(<BusinessProgressWorkspace />);
    fireEvent.change(await screen.findByRole('combobox', { name: 'Pilih mustahik' }), { target: { value: '8' } });
    fireEvent.change(await screen.findByLabelText('Jenis usaha'), { target: { value: 'Warung makanan' } });
    fireEvent.change(screen.getByLabelText('Omzet baseline sebelum bantuan (Rp)'), { target: { value: '1500000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan profil usaha' }));
    await waitFor(() => expect(createBusinessProfile).toHaveBeenCalledWith({ mustahik_id: '8', baseline_turnover: 1500000, business_type: 'Warung makanan', program: 'ZChicken' }));
    await waitFor(() => expect(screen.getByLabelText('Tanggal mulai')).toBeInTheDocument());
    fireEvent.change(screen.getByLabelText('Tanggal mulai'), { target: { value: '2026-11-01' } });
    fireEvent.change(screen.getByLabelText('Omzet (Rp)'), { target: { value: '2000000' } });
    const invalidFile = new File(['notes'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(screen.getByLabelText('Foto monitoring (hingga 3)'), { target: { files: [invalidFile] } });
    fireEvent.click(screen.getByRole('button', { name: 'Kirim laporan' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Maksimal 3 foto JPG/PNG');
    expect(createBusinessReport).not.toHaveBeenCalled();
  });
});
