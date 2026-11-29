import { describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, within } from '@testing-library/react';
import PublicPortalPage from './page';
import Link from 'next/link';

vi.mock('next/link', () => ({
  default: vi.fn(({ href, children, ...props }) => (
    <a data-testid="next-link" href={href} {...props}>
      {children}
    </a>
  )),
}));

describe('PublicPortalPage', () => {
  it('links visitors to functional application, tracking routes, and displays requirements card', () => {
    render(<PublicPortalPage />);

    // Card 1: Cek status
    const trackingLink = screen.getByRole('link', { name: /cek status pengajuan/i });
    expect(trackingLink).toHaveAttribute('href', '/cek-pengajuan');
    expect(trackingLink).toHaveAttribute('data-testid', 'next-link');

    // Card 2: Permohonan bantuan
    const intakeLink = screen.getByRole('link', { name: /ajukan bantuan/i });
    expect(intakeLink).toHaveAttribute('href', '/pengajuan');
    expect(intakeLink).toHaveAttribute('data-testid', 'next-link');

    // Card 3: Persyaratan pengajuan di samping permohonan bantuan
    const reqCard = screen.getByRole('button', { name: /persyaratan pengajuan/i });
    expect(reqCard).toBeInTheDocument();
    expect(screen.getByText(/lihat persyaratan lengkap/i)).toBeInTheDocument();

    // Clicking card opens the requirements modal
    fireEvent.click(reqCard);
    expect(screen.getByRole('dialog', { name: /persyaratan pengajuan bantuan/i })).toBeInTheDocument();
    expect(screen.getByText(/dokumen persyaratan umum \(wajib ada\)/i)).toBeInTheDocument();
    expect(screen.getByText(/fotokopi ktp pemohon/i)).toBeInTheDocument();

    // Close modal
    const closeBtn = screen.getByLabelText(/tutup jendela persyaratan/i);
    fireEvent.click(closeBtn);
    expect(screen.queryByRole('dialog', { name: /persyaratan pengajuan bantuan/i })).not.toBeInTheDocument();
  });

  it('renders the seven public mustahik services and their details', () => {
    render(<PublicPortalPage />);
    expect(screen.getByRole('heading', { name: /7 layanan baznas kota tangerang/i })).toBeInTheDocument();
    const serviceNames = [
      'Bantuan Kesehatan', 'Bantuan Pendidikan', 'Bantuan Biaya Hidup',
      'Bantuan Modal Usaha', 'Bantuan Bedah Rumah', 'Bantuan Kemanusiaan',
      'Bantuan Hutang Piutang (Kontrakan dan PDAM)',
    ];
    const serviceSection = screen.getByRole('region', { name: /7 layanan baznas kota tangerang/i });
    expect(within(serviceSection).getAllByRole('button', { name: /lihat persyaratan/i })).toHaveLength(7);
    serviceNames.forEach((name) => expect(screen.getByRole('heading', { name })).toBeInTheDocument());
  });

  it('renders FAQ section directly after 5 program with expandable accordion', () => {
    render(<PublicPortalPage />);

    // FAQ section heading
    expect(screen.getByRole('heading', { name: /pertanyaan yang sering diajukan \(faq\)/i })).toBeInTheDocument();

    // FAQ questions
    expect(screen.getByText(/siapa saja yang berhak mengajukan permohonan bantuan/i)).toBeInTheDocument();
    expect(screen.getByText(/berapa biaya pengajuan dan survei bantuan baznas/i)).toBeInTheDocument();

    // Click second FAQ item to expand
    const secondFaqButton = screen.getByRole('button', { name: /berapa biaya pengajuan dan survei bantuan baznas/i });
    fireEvent.click(secondFaqButton);
    expect(screen.getByText(/seluruh layanan baznas kota tangerang adalah 100% bebas biaya \(gratis\)/i)).toBeInTheDocument();
  });

  it('renders Layanan Bebas Biaya & WhatsApp admin BAZNAS guidance underneath FAQ', () => {
    render(<PublicPortalPage />);

    // Layanan 100% Bebas Biaya
    expect(screen.getByText(/komitmen integritas/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /layanan 100% bebas biaya/i })).toBeInTheDocument();

    // WhatsApp Helpdesk CTA
    const waHeading = screen.getByRole('heading', { name: /pusat bantuan resmi baznas/i });
    expect(waHeading).toBeInTheDocument();

    const waLink = screen.getByRole('link', { name: /chat whatsapp/i });
    expect(waLink).toHaveAttribute('href');
    expect(waLink.getAttribute('href')).toContain('wa.me/6285159008423');
    expect(waLink).toHaveAttribute('target', '_blank');
  });

  it('renders canonical address in footer and helpdesk', () => {
    render(<PublicPortalPage />);
    const address = 'Jl. Nyimas Melati No. 21 A Kel. Sukarasa Kec. Tangerang, Kota Tangerang, Banten 15111';
    expect(screen.getAllByText(address).length).toBeGreaterThanOrEqual(2);
  });

  it('renders cross-host login CTA using native <a> instead of Next <Link> to avoid RSC CORS errors', () => {
    render(<PublicPortalPage />);

    const loginLink = screen.getByRole('link', { name: /portal amil sim/i });
    expect(loginLink).toHaveAttribute('href', '/login');
    expect(loginLink.tagName.toLowerCase()).toBe('a');
    expect(loginLink).not.toHaveAttribute('data-testid');

    const calledHrefs = vi.mocked(Link).mock.calls.map((call) => call[0].href);
    expect(calledHrefs).not.toContain('/login');
  });

  it('uses the official logo in public navigation and footer and keeps layout balanced and fluid', () => {
    render(<PublicPortalPage />);
    const logos = screen.getAllByRole('img').filter((img) => img.getAttribute('src') === '/baznas-logo.png');
    expect(logos).toHaveLength(2);
    expect(screen.getByRole('contentinfo')).toContainElement(logos[1]);
    expect(screen.getByRole('main')).toHaveClass('px-4');
    expect(screen.getByRole('main').className).toContain('max-w-7xl');
  });
});
