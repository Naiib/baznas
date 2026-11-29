import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PublicApplicationUpdate } from './PublicApplicationUpdate';

const { trackPublicApplication, getPublicApplicationCompleteness, uploadPublicApplicationUpdate } = vi.hoisted(() => ({ trackPublicApplication: vi.fn(), getPublicApplicationCompleteness: vi.fn(), uploadPublicApplicationUpdate: vi.fn() }));
vi.mock('@/lib/api/client', () => ({
  api: { trackPublicApplication, getPublicApplicationCompleteness, uploadPublicApplicationUpdate },
  ApiError: class ApiError extends Error { status = 404; },
}));

const code = 'BAZ.KT-2-PK-261011-0001';
const incomplete = { success: true, data: { file_no: code, registration_code: code, status: 'Diajukan', program: 'Program Pendidikan', request_title: 'Biaya sekolah', complete: false, missing_documents: ['surat_permohonan', 'foto_rumah_depan'] } };

describe('PublicApplicationUpdate', () => {
  beforeEach(() => { trackPublicApplication.mockReset(); getPublicApplicationCompleteness.mockReset(); uploadPublicApplicationUpdate.mockReset(); });

  it('resolves NIK to registration code, renders complete checklist, uploads missing file, and refreshes status', async () => {
    trackPublicApplication.mockResolvedValue({ data: { mustahik: { file_no: code, registration_code: code } } });
    getPublicApplicationCompleteness.mockResolvedValueOnce(incomplete).mockResolvedValueOnce({ ...incomplete, data: { ...incomplete.data, complete: true, missing_documents: [] } });
    uploadPublicApplicationUpdate.mockResolvedValue({ success: true, data: { registration_code: code, uploaded_count: 1, updated: [] } });
    render(<PublicApplicationUpdate />);
    fireEvent.change(screen.getByLabelText(/kode registrasi atau nik/i), { target: { value: '3671012345678901' } });
    fireEvent.click(screen.getByRole('button', { name: 'Periksa berkas' }));
    expect(await screen.findByText('Biaya sekolah')).toBeInTheDocument();
    expect(trackPublicApplication).toHaveBeenCalledWith('3671012345678901');
    expect(getPublicApplicationCompleteness).toHaveBeenCalledWith(code);
    expect(screen.getAllByText('Tersedia').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Perlu dilengkapi')).toHaveLength(2);
    const file = new File(['valid pdf bytes'], 'surat.pdf', { type: 'application/pdf' });
    fireEvent.change(screen.getByLabelText(/surat permohonan/i), { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: /kirim dokumen susulan/i }));
    await waitFor(() => expect(uploadPublicApplicationUpdate).toHaveBeenCalled());
    const [submittedCode, submittedPayload] = uploadPublicApplicationUpdate.mock.calls[0] ?? [];
    expect(submittedCode).toBe(code);
    expect([...(submittedPayload as FormData)].map(([key]) => key)).toEqual(['surat_permohonan']);
    await screen.findByText('Berkas persyaratan lengkap.');
    expect(getPublicApplicationCompleteness).toHaveBeenCalledTimes(2);
    expect(await screen.findByRole('status')).toHaveTextContent(/status kelengkapan telah diperbarui/i);
  });

  it('looks up a registration code directly and handles a complete application without upload form', async () => {
    getPublicApplicationCompleteness.mockResolvedValue({ success: true, data: { ...incomplete.data, complete: true, missing_documents: [] } });
    render(<PublicApplicationUpdate />);
    fireEvent.change(screen.getByLabelText(/kode registrasi atau nik/i), { target: { value: code } });
    fireEvent.click(screen.getByRole('button', { name: 'Periksa berkas' }));
    expect(await screen.findByText('Berkas persyaratan lengkap.')).toBeInTheDocument();
    expect(getPublicApplicationCompleteness).toHaveBeenCalledWith(code);
    expect(screen.queryByRole('button', { name: /kirim dokumen susulan/i })).not.toBeInTheDocument();
  });

  it('normalizes lowercase registration codes before lookup and stores the normalized code for updates', async () => {
    getPublicApplicationCompleteness.mockResolvedValue(incomplete);
    render(<PublicApplicationUpdate />);
    fireEvent.change(screen.getByLabelText(/kode registrasi atau nik/i), { target: { value: code.toLowerCase() } });
    fireEvent.click(screen.getByRole('button', { name: 'Periksa berkas' }));
    expect(await screen.findByText('Biaya sekolah')).toBeInTheDocument();
    expect(getPublicApplicationCompleteness).toHaveBeenCalledWith(code);

    uploadPublicApplicationUpdate.mockResolvedValue({ success: true });
    fireEvent.change(screen.getByLabelText(/surat permohonan/i), { target: { files: [new File(['x'], 'doc.pdf', { type: 'application/pdf' })] } });
    fireEvent.click(screen.getByRole('button', { name: /kirim dokumen susulan/i }));
    await waitFor(() => expect(uploadPublicApplicationUpdate).toHaveBeenCalledWith(code, expect.any(FormData)));
  });

  it('validates input and reports not-found and PATCH failures without false success', async () => {
    render(<PublicApplicationUpdate />);
    fireEvent.change(screen.getByLabelText(/kode registrasi atau nik/i), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Periksa berkas' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/nik 16 digit/i);
    expect(getPublicApplicationCompleteness).not.toHaveBeenCalled();
    getPublicApplicationCompleteness.mockRejectedValueOnce(Object.assign(new Error('Pengajuan tidak ditemukan.'), { status: 404 }));
    fireEvent.change(screen.getByLabelText(/kode registrasi atau nik/i), { target: { value: code } });
    fireEvent.click(screen.getByRole('button', { name: 'Periksa berkas' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/pengajuan tidak ditemukan/i);
    getPublicApplicationCompleteness.mockResolvedValue(incomplete);
    fireEvent.click(screen.getByRole('button', { name: 'Periksa berkas' }));
    await screen.findByText('Biaya sekolah');
    uploadPublicApplicationUpdate.mockRejectedValue(new Error('Upload gagal'));
    fireEvent.change(screen.getByLabelText(/surat permohonan/i), { target: { files: [new File(['x'], 'doc.pdf', { type: 'application/pdf' })] } });
    fireEvent.click(screen.getByRole('button', { name: /kirim dokumen susulan/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Upload gagal');
    expect(screen.queryByText(/dokumen berhasil dikirim/i)).not.toBeInTheDocument();
    expect(getPublicApplicationCompleteness).toHaveBeenCalledTimes(2);
  });
});
