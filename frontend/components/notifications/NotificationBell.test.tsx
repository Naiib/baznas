import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NotificationBell } from './NotificationBell';
import { api } from '@/lib/api/client';

vi.mock('next/link', () => ({ default: ({ children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a {...props}>{children}</a> }));
vi.mock('@/lib/api/client', () => ({ api: { getNotifications: vi.fn() } }));

describe('NotificationBell', () => {
  afterEach(() => vi.clearAllMocks());

  it('loads authenticated notification data through the shared API client', async () => {
    vi.mocked(api.getNotifications).mockResolvedValue({ success: true, data: [{
      id: 9, entity_type: 'task', entity_id: 42, event_type: 'assigned', is_read: false,
      payload: { title: 'Tugas terverifikasi' }, created_at: '2026-11-12T10:00:00Z',
    }] });
    render(<NotificationBell />);

    await waitFor(() => expect(api.getNotifications).toHaveBeenCalledOnce());
    expect(screen.getByRole('button', { name: 'Notifikasi sistem (1 belum dibaca)' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Notifikasi sistem (1 belum dibaca)' }));
    expect(screen.getByText('Tugas terverifikasi')).toBeInTheDocument();
  });

  it('does not fabricate notifications when the bearer request is unauthorized', async () => {
    vi.mocked(api.getNotifications).mockRejectedValue(new Error('HTTP 401'));
    render(<NotificationBell />);

    await waitFor(() => expect(api.getNotifications).toHaveBeenCalledOnce());
    expect(screen.getByRole('button', { name: 'Notifikasi sistem (0 belum dibaca)' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Notifikasi sistem (0 belum dibaca)' }));
    expect(screen.getByText('Tidak ada notifikasi saat ini')).toBeInTheDocument();
    expect(screen.queryByText(/Verifikasi faktual calon mustahik/)).not.toBeInTheDocument();
  });
});
