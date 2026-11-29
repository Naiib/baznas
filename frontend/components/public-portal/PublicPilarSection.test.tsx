import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PublicPilarSection } from './PublicPilarSection';

const services = [
  'Bantuan Kesehatan', 'Bantuan Pendidikan', 'Bantuan Biaya Hidup',
  'Bantuan Modal Usaha', 'Bantuan Bedah Rumah', 'Bantuan Kemanusiaan',
  'Bantuan Hutang Piutang (Kontrakan dan PDAM)',
];

describe('PublicPilarSection', () => {
  it('shows exactly seven service cards with the requested names', () => {
    render(<PublicPilarSection />);
    expect(screen.getByRole('heading', { name: '7 Layanan BAZNAS Kota Tangerang' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /lihat persyaratan/i })).toHaveLength(7);
    services.forEach((name) => expect(screen.getByRole('heading', { name })).toBeInTheDocument());
    expect(screen.queryByText(/tangerang cerdas|tangerang sehat|5 pilar/i)).not.toBeInTheDocument();
  });

  it('opens each selected service with its full requirements', () => {
    render(<PublicPilarSection />);
    fireEvent.click(screen.getByRole('button', { name: /lihat persyaratan bantuan kesehatan/i }));
    expect(screen.getByRole('dialog', { name: 'Bantuan Kesehatan' })).toBeInTheDocument();
    expect(screen.getByText('Rincian tunggakan BPJS Kesehatan')).toBeInTheDocument();
    expect(screen.getByText('Resume medis dan rincian biaya pengobatan')).toBeInTheDocument();
  });

  it('separates SD/SMP/SMA/tebus ijazah and S1 requirements', () => {
    render(<PublicPilarSection />);
    fireEvent.click(screen.getByRole('button', { name: /lihat persyaratan bantuan pendidikan/i }));
    expect(screen.getByRole('heading', { name: 'SD / SMP / SMA / Tebus Ijazah' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'S1' })).toBeInTheDocument();
    expect(screen.getByText('Surat keterangan lulus khusus pengambilan ijazah')).toBeInTheDocument();
    expect(screen.getByText('Surat keterangan aktif dari kampus')).toBeInTheDocument();
    expect(screen.getByText('Nomor rekening sekolah')).toBeInTheDocument();
  });

  it('closes from the close button, backdrop and Escape, returning focus to the card', () => {
    render(<PublicPilarSection />);
    const trigger = screen.getByRole('button', { name: /lihat persyaratan bantuan biaya hidup/i });
    trigger.focus();
    fireEvent.click(trigger);
    expect(screen.getByRole('button', { name: 'Tutup persyaratan' })).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    const backdrop = screen.getByRole('dialog').parentElement!;
    fireEvent.mouseDown(backdrop, { target: backdrop });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('button', { name: 'Tutup persyaratan' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
