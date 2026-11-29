import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RkatCoaWorkspace } from './RkatCoaWorkspace';
import { ApiError } from '@/lib/api/client';

const { apiFetch, useAuth } = vi.hoisted(() => ({ apiFetch: vi.fn(), useAuth: vi.fn() }));
vi.mock('@/lib/api/client', () => ({ apiFetch, ApiError: class ApiError extends Error { status: number; constructor(message: string, status: number) { super(message); this.status = status; } } }));
vi.mock('@/components/auth/AuthProvider', () => ({ useAuth }));

describe('RkatCoaWorkspace', () => {
  beforeEach(() => {
    apiFetch.mockReset();
    useAuth.mockReset();
    useAuth.mockReturnValue({ user: { role: 'admin', level: 'admin' } });
    apiFetch.mockResolvedValue({ success: true, data: [] });
  });

  it('loads permitted lists and exposes empty state, tabs and create form', async () => {
    render(<RkatCoaWorkspace />);
    expect(await screen.findByText(/belum ada akun rkat/i)).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith(expect.stringMatching(/\/api\/rkat\/accounts\?fiscal_year=/), undefined);
    fireEvent.click(screen.getByRole('tab', { name: 'Master COA' }));
    expect(await screen.findByText(/belum ada akun coa/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /tambah akun/i }));
    expect(screen.getByLabelText('Kode akun')).toBeInTheDocument();
  });

  it('submits a valid RKAT account and reports success', async () => {
    render(<RkatCoaWorkspace />);
    await waitFor(() => expect(apiFetch).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: /tambah akun/i }));
    fireEvent.change(screen.getByLabelText('Kode akun'), { target: { value: 'RK-01' } });
    fireEvent.change(screen.getByLabelText('Nama akun'), { target: { value: 'Bantuan pendidikan' } });
    fireEvent.change(screen.getByLabelText('Pagu anggaran (Rp)'), { target: { value: '1500000' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Simpan' }).closest('form')!);
    expect(await screen.findByRole('status')).toHaveTextContent(/perubahan berhasil disimpan/i);
    expect(apiFetch).toHaveBeenCalledWith('/api/rkat/accounts', expect.objectContaining({ method: 'POST', body: expect.stringContaining('RK-01') }));
  });

  it('does not request protected data for Staff, even on the direct settings view', () => {
    useAuth.mockReturnValue({ user: { role: 'penyaluran', level: 'staff' } });
    render(<RkatCoaWorkspace />);
    expect(screen.getByText(/akses rkat & coa tidak tersedia/i)).toBeInTheDocument();
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it('allows Pimpinan and Manager Keuangan only when the explicit management capability is present', async () => {
    useAuth.mockReturnValue({ user: { role: 'penyaluran', level: 'pimpinan' } });
    const { unmount } = render(<RkatCoaWorkspace />);
    await waitFor(() => expect(apiFetch).toHaveBeenCalled());
    unmount();
    apiFetch.mockClear();
    useAuth.mockReturnValue({ user: { role: 'keuangan', level: 'manager', capabilities: ['keuangan:system:manage'] } });
    const manager = render(<RkatCoaWorkspace />);
    await waitFor(() => expect(apiFetch).toHaveBeenCalled());
    manager.unmount();
    apiFetch.mockClear();
    useAuth.mockReturnValue({ user: { role: 'keuangan', level: 'manager' } });
    render(<RkatCoaWorkspace />);
    expect(screen.getByText(/akses rkat & coa tidak tersedia/i)).toBeInTheDocument();
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it('clears protected rows and reports backend 403 without exposing response data', async () => {
    const forbidden = new ApiError('sensitive payload', 403);
    apiFetch.mockRejectedValue(forbidden);
    render(<RkatCoaWorkspace />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/akses ditolak oleh server/i);
    expect(screen.queryByText('sensitive payload')).not.toBeInTheDocument();
  });

  it('rejects invalid allocation values before posting', async () => {
    apiFetch.mockResolvedValue({ success: true, data: [] });
    render(<RkatCoaWorkspace />);
    await waitFor(() => expect(apiFetch).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('tab', { name: 'Mapping' }));
    fireEvent.click(screen.getByRole('button', { name: /tambah mapping/i }));
    fireEvent.change(screen.getByLabelText(/persentase alokasi/i), { target: { value: '120' } });
    fireEvent.submit(screen.getByRole('button', { name: /simpan mapping/i }).closest('form')!);
    expect(await screen.findByRole('alert')).toHaveTextContent(/lebih dari 0 sampai 100/i);
    expect(apiFetch).not.toHaveBeenCalledWith('/api/rkat-coa-mappings', expect.objectContaining({ method: 'POST' }));
  });

  it('keeps a forbidden mutation at the server boundary and exposes no protected payload', async () => {
    apiFetch.mockResolvedValue({ success: true, data: [] });
    render(<RkatCoaWorkspace />);
    await waitFor(() => expect(apiFetch).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: /tambah akun/i }));
    fireEvent.change(screen.getByLabelText('Kode akun'), { target: { value: 'RK-01' } });
    fireEvent.change(screen.getByLabelText('Nama akun'), { target: { value: 'Bantuan' } });
    fireEvent.change(screen.getByLabelText('Pagu anggaran (Rp)'), { target: { value: '1000' } });
    apiFetch.mockRejectedValueOnce(new ApiError('restricted body', 403));
    fireEvent.submit(screen.getByRole('button', { name: 'Simpan' }).closest('form')!);
    expect(await screen.findByRole('alert')).toHaveTextContent(/server menolak perubahan \(403\)/i);
    expect(screen.queryByText('restricted body')).not.toBeInTheDocument();
  });
});
