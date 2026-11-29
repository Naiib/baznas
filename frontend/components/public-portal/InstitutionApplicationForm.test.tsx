import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { InstitutionApplicationForm } from './InstitutionApplicationForm';

const { submitPublicApplication } = vi.hoisted(() => ({ submitPublicApplication: vi.fn() }));
vi.mock('@/lib/api/client', () => ({
  ApiError: class ApiError extends Error { field_errors?: Record<string, string>; constructor(message: string, _status: number, _data?: unknown, _code?: string, fields?: Record<string, string>) { super(message); this.field_errors = fields; } },
  api: { submitPublicApplication },
}));

const fillRequiredFields = () => {
  for (const [label, value] of [
    ['Nama lembaga', 'Yayasan Harapan'], ['Jenis lembaga', 'Yayasan'], ['Alamat', 'Jl. Melati 1'],
    ['Kecamatan', 'Tangerang'], ['Kelurahan', 'Sukarasa'], ['Nama PIC', 'Siti Aminah'],
    ['Jabatan', 'Ketua'], ['No. HP/WhatsApp PIC', '081234567890'], ['Program pilar BAZNAS', 'Tangerang Cerdas'],
    ['Judul permohonan/kegiatan', 'Bantuan pendidikan'],
  ]) fireEvent.change(screen.getByText(label, { exact: false }).closest('label')!.querySelector('input')!, { target: { value } });
};

const attachAllDocuments = () => {
  for (const label of ['KTP PIC', 'Surat permohonan resmi lembaga', 'Akta/SK Kemenkumham atau keterangan terdaftar', 'Surat rekomendasi', 'Bukti rekening bank lembaga']) {
    fireEvent.change(screen.getByLabelText(label), { target: { files: [new File(['dokumen'], 'dokumen.pdf', { type: 'application/pdf' })] } });
  }
};

describe('InstitutionApplicationForm', () => {
  beforeEach(() => submitPublicApplication.mockReset());

  it('requires identity and request fields before considering a submission', () => {
    render(<InstitutionApplicationForm />);
    fireEvent.click(screen.getByRole('button', { name: /kirim permohonan/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/lengkapi identitas lembaga, pic, alamat, program, dan kebutuhan/i);
    expect(submitPublicApplication).not.toHaveBeenCalled();
  });

  it('rejects a PIC NIK that is not 16 digits', () => {
    render(<InstitutionApplicationForm />);
    fillRequiredFields();
    fireEvent.change(screen.getByLabelText(/nik pic/i), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: /kirim permohonan/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/nik pic harus terdiri dari 16 digit/i);
    expect(submitPublicApplication).not.toHaveBeenCalled();
  });

  it('requires every institution document', () => {
    render(<InstitutionApplicationForm />);
    fillRequiredFields();
    fireEvent.change(screen.getByLabelText(/nik pic/i), { target: { value: '3671012345678901' } });
    fireEvent.click(screen.getByRole('button', { name: /kirim permohonan/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/unggah seluruh dokumen wajib/i);
    expect(screen.getByRole('alert')).toHaveTextContent(/bukti rekening bank lembaga/i);
    expect(submitPublicApplication).not.toHaveBeenCalled();
  });

  it('submits a complete request including institution bank account document key', async () => {
    submitPublicApplication.mockResolvedValueOnce({
      success: true,
      data: { registration_code: 'BAZ.KT-2-PK-261011-0001' },
    });
    render(<InstitutionApplicationForm />);
    fillRequiredFields();
    fireEvent.change(screen.getByLabelText(/nik pic/i), { target: { value: '3671012345678901' } });
    attachAllDocuments();
    fireEvent.click(screen.getByRole('button', { name: /kirim permohonan/i }));
    expect(submitPublicApplication).toHaveBeenCalled();
    expect(await screen.findByText(/nomor registrasi dari server/i)).toBeInTheDocument();
    expect(screen.getByText('BAZ.KT-2-PK-261011-0001')).toBeInTheDocument();
  });
});
