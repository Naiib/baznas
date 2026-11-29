import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { api } from '@/lib/api/client';
import { DesilReferenceLink } from './DesilReferenceLink';

vi.mock('@/lib/api/client', () => ({ api: { getDesilReference: vi.fn() } }));

describe('DesilReferenceLink', () => {
  afterEach(() => vi.clearAllMocks());

  it('renders the verified official URL returned by the API', async () => {
    vi.mocked(api.getDesilReference).mockResolvedValue({ success: true, data: { min: 1, max: 10, verification_url: 'https://cekbansos.kemensos.go.id/' } });
    render(<DesilReferenceLink />);
    const link = await screen.findByRole('link', { name: /portal resmi kemensos/i });
    expect(link).toHaveAttribute('href', 'https://cekbansos.kemensos.go.id/');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('does not render a non-official URL from the API', async () => {
    vi.mocked(api.getDesilReference).mockResolvedValue({ success: true, data: { min: 1, max: 10, verification_url: 'https://example.com' } });
    render(<DesilReferenceLink />);
    await waitFor(() => expect(api.getDesilReference).toHaveBeenCalled());
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
