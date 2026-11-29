import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { api } from '@/lib/api/client';
import { MustahikChangeHistory } from './MustahikChangeHistory';

vi.mock('@/lib/api/client', () => ({ api: { getMustahikChanges: vi.fn() } }));

describe('MustahikChangeHistory', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows field delta, actor and timestamp from the API', async () => {
    vi.mocked(api.getMustahikChanges).mockResolvedValue({
      success: true,
      data: [{ id: 4, mustahik_id: 9, actor_id: 2, actor_role: 'staff', actor_division: 'penyaluran', field_name: 'alamat', old_value: 'Jalan Lama', new_value: 'Jalan Baru', created_at: '2026-11-09T06:00:00Z' }],
      pagination: { limit: 100, offset: 0, total: 1 },
    });
    render(<MustahikChangeHistory mustahikId={9} />);
    expect(await screen.findByText('alamat')).toBeInTheDocument();
    expect(screen.getByText('Jalan Lama')).toBeInTheDocument();
    expect(screen.getByText('Jalan Baru')).toBeInTheDocument();
    expect(screen.getByText(/Diubah oleh 2 · staff · penyaluran/)).toBeInTheDocument();
    expect(api.getMustahikChanges).toHaveBeenCalledWith(9);
  });

  it('shows API failures without fabricating history', async () => {
    vi.mocked(api.getMustahikChanges).mockRejectedValue(new Error('Tidak diizinkan'));
    render(<MustahikChangeHistory mustahikId={42} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Tidak diizinkan');
  });
});
