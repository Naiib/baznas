import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AmilTaskCenter } from './AmilTaskCenter';

const { getWorkTasks, updateWorkTask } = vi.hoisted(() => ({ getWorkTasks: vi.fn(), updateWorkTask: vi.fn() }));
vi.mock('@/lib/api/client', () => ({ api: { getWorkTasks, updateWorkTask } }));
vi.mock('@/components/auth/AuthProvider', () => ({ useAuth: () => ({ user: { id: 'admin-1', role: 'admin', level: 'admin' } }) }));

describe('AmilTaskCenter', () => {
  beforeEach(() => {
    getWorkTasks.mockReset().mockResolvedValue({ success: true, data: [
      { id: 3, title: 'Verifikasi permohonan', description: 'Periksa berkas', status: 'pending', due_at: '2026-11-10T10:00:00Z', overdue: true, division: 'penyaluran', program: 'Tangerang Cerdas' },
    ] });
    updateWorkTask.mockReset().mockResolvedValue({ success: true, data: {} });
  });

  it('loads tasks from the work-task API with the selected tab and shows overdue state', async () => {
    render(<AmilTaskCenter />);
    expect(await screen.findByText('Verifikasi permohonan')).toBeInTheDocument();
    expect(getWorkTasks).toHaveBeenCalledWith({ filter: 'mine' });
    expect(screen.getAllByText('Terlambat').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('tab', { name: 'Tugas Divisi' }));
    await waitFor(() => expect(getWorkTasks).toHaveBeenLastCalledWith({ filter: 'division' }));
  });

  it('submits an allowed completion action and shows API failures', async () => {
    render(<AmilTaskCenter />);
    fireEvent.click(await screen.findByRole('button', { name: 'Tandai selesai' }));
    await waitFor(() => expect(updateWorkTask).toHaveBeenCalledWith(3, 'completed'));
    updateWorkTask.mockRejectedValueOnce(new Error('Akses ditolak'));
    fireEvent.click(screen.getByRole('button', { name: 'Tandai selesai' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Akses ditolak');
  });
});
