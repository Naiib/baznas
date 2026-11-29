import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PublicApplicationForm } from './PublicApplicationForm';

const { submitPublicApplication, downloadSuratPermohonan } = vi.hoisted(() => ({ submitPublicApplication: vi.fn(), downloadSuratPermohonan: vi.fn() }));

vi.mock('@/lib/api/client', () => ({
  ApiError: class ApiError extends Error { field_errors?: Record<string, string>; constructor(message: string, _status: number, _data?: unknown, _code?: string, fields?: Record<string, string>) { super(message); this.field_errors = fields; } },
  api: { submitPublicApplication, downloadSuratPermohonan, getPublicMasterData: vi.fn().mockResolvedValue({ success: true, data: [] }) },
}));

describe('PublicApplicationForm', () => {
  beforeEach(() => {
    submitPublicApplication.mockReset();
    downloadSuratPermohonan.mockReset().mockResolvedValue(new Blob(['pdf content'], { type: 'application/pdf' }));
  });

  it('keeps the visitor on the identity step when required fields are empty', async () => {
    render(<PublicApplicationForm />);

    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));

    expect(screen.getByText(/nama lengkap wajib diisi/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /data pemohon/i })).toBeInTheDocument();
  });

  it('requires every document and submits all files successfully to the backend', async () => {
    submitPublicApplication.mockResolvedValue({
      success: true,
      data: { id: 44, file_no: 'BAZ.KT-2-PK-261011-0044', registration_code: 'BAZ.KT-2-PK-261011-0044' },
    });
    render(<PublicApplicationForm />);

    fireEvent.change(screen.getByLabelText(/nama lengkap/i), { target: { value: 'Siti Aminah' } });
    fireEvent.change(screen.getByLabelText(/^nik/i), { target: { value: '3671012345678901' } });
    fireEvent.change(screen.getByLabelText(/nomor kartu keluarga/i), { target: { value: '3671012345678902' } });
    fireEvent.change(screen.getByLabelText(/whatsapp/i), { target: { value: '081234567890' } });
    fireEvent.change(screen.getByLabelText(/pernah mengajukan sebelumnya/i), { target: { value: 'Tidak' } });
    fireEvent.change(screen.getByLabelText(/desil/i), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    fireEvent.change(screen.getByLabelText(/alamat domisili/i), { target: { value: 'Jl. Melati No. 1' } });
    fireEvent.change(screen.getByLabelText(/kelurahan/i), { target: { value: 'Sukarasa' } });
    fireEvent.change(screen.getByLabelText(/penghasilan bulanan/i), { target: { value: '1000000' } });
    fireEvent.change(screen.getByLabelText(/kepemilikan rumah/i), { target: { value: 'Kontrak' } });
    fireEvent.change(screen.getByLabelText(/daya listrik/i), { target: { value: '900 VA' } });
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    fireEvent.change(screen.getByLabelText(/uraian kebutuhan/i), { target: { value: 'Bantuan biaya sekolah' } });
    fireEvent.change(screen.getByLabelText(/nama penerima manfaat/i), { target: { value: 'Siti Aminah' } });
    fireEvent.change(screen.getByLabelText(/sub-program bantuan/i), { target: { value: 'Biaya SPP Sekolah' } });
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    fireEvent.change(screen.getByLabelText(/unggah ktp/i), { target: { files: [new File(['ktp'], 'ktp.jpg', { type: 'image/jpeg' })] } });
    fireEvent.change(screen.getByLabelText(/unggah kartu keluarga/i), { target: { files: [new File(['kk'], 'kk.jpg', { type: 'image/jpeg' })] } });
    for (const label of [/rekomendasi upz/i, /surat keterangan kelurahan/i, /surat permohonan bertanda tangan/i, /foto rumah tampak depan/i, /foto rumah bagian dalam/i, /foto kamar mandi/i, /bukti buku tabungan/i]) {
      fireEvent.change(screen.getByLabelText(label), { target: { files: [new File(['doc'], 'doc.pdf', { type: 'application/pdf' })] } });
    }
    fireEvent.change(screen.getByLabelText(/jenis penerima rekening/i), { target: { value: 'Pribadi' } });
    fireEvent.change(screen.getByLabelText(/nama bank/i), { target: { value: 'Bank BSI' } });
    fireEvent.change(screen.getByLabelText(/nomor rekening/i), { target: { value: '1234567890' } });
    fireEvent.change(screen.getByLabelText(/nama pemilik rekening/i), { target: { value: 'Siti Aminah' } });
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    fireEvent.click(screen.getByLabelText(/saya menyatakan/i));
    fireEvent.click(screen.getByRole('button', { name: /kirim pengajuan/i }));

    expect(submitPublicApplication).toHaveBeenCalled();
    expect(await screen.findByText('BAZ.KT-2-PK-261011-0044')).toBeInTheDocument();
  });

  it('keeps application mode fixed to individual', () => {
    render(<PublicApplicationForm />);
    expect(screen.getAllByText(/status pemohon: individu/i)).toHaveLength(2);
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.getByLabelText(/nama lengkap/i)).toBeInTheDocument();
  });

  it('opens desil education guidance in a dismissible dialog', () => {
    render(<PublicApplicationForm />);
    fireEvent.click(screen.getByRole('button', { name: /apa itu desil/i }));
    expect(screen.getByRole('dialog')).toHaveTextContent(/sepuluh tingkat kesejahteraan/i);
    fireEvent.click(screen.getByRole('button', { name: /tutup/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('clears the prior sub-program when program changes', () => {
    render(<PublicApplicationForm />);
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    fireEvent.change(screen.getByLabelText(/nama lengkap/i), { target: { value: 'Siti' } });
    fireEvent.change(screen.getByLabelText(/^nik/i), { target: { value: '3671012345678901' } });
    fireEvent.change(screen.getByLabelText(/nomor kartu keluarga/i), { target: { value: '3671012345678902' } });
    fireEvent.change(screen.getByLabelText(/whatsapp/i), { target: { value: '081234567890' } });
    fireEvent.change(screen.getByLabelText(/pernah mengajukan sebelumnya/i), { target: { value: 'Tidak' } });
    fireEvent.change(screen.getByLabelText(/desil/i), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    fireEvent.change(screen.getByLabelText(/alamat domisili/i), { target: { value: 'Jl. Melati' } });
    fireEvent.change(screen.getByLabelText(/kelurahan/i), { target: { value: 'Sukarasa' } });
    fireEvent.change(screen.getByLabelText(/penghasilan bulanan/i), { target: { value: '1000' } });
    fireEvent.change(screen.getByLabelText(/jumlah tanggungan/i), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText(/kepemilikan rumah/i), { target: { value: 'Kontrak' } });
    fireEvent.change(screen.getByLabelText(/daya listrik/i), { target: { value: '900 VA' } });
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    const subProgram = screen.getByLabelText(/sub-program bantuan/i);
    fireEvent.change(subProgram, { target: { value: 'Biaya SPP Sekolah' } });
    fireEvent.change(screen.getByLabelText('Program bantuan'), { target: { value: 'Tangerang Sehat' } });
    expect(subProgram).toHaveValue('');
    expect(screen.queryByRole('option', { name: 'Biaya SPP Sekolah' })).not.toBeInTheDocument();
  });

  it('blocks progress when required account fields are empty even if KTP and KK are present', () => {
    render(<PublicApplicationForm />);
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    fireEvent.change(screen.getByLabelText(/nama lengkap/i), { target: { value: 'Siti' } });
    fireEvent.change(screen.getByLabelText(/^nik/i), { target: { value: '3671012345678901' } });
    fireEvent.change(screen.getByLabelText(/nomor kartu keluarga/i), { target: { value: '3671012345678902' } });
    fireEvent.change(screen.getByLabelText(/whatsapp/i), { target: { value: '081234567890' } });
    fireEvent.change(screen.getByLabelText(/pernah mengajukan sebelumnya/i), { target: { value: 'Tidak' } });
    fireEvent.change(screen.getByLabelText(/desil/i), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    fireEvent.change(screen.getByLabelText(/alamat domisili/i), { target: { value: 'Jl. Melati' } });
    fireEvent.change(screen.getByLabelText(/kelurahan/i), { target: { value: 'Sukarasa' } });
    fireEvent.change(screen.getByLabelText(/penghasilan bulanan/i), { target: { value: '1000' } });
    fireEvent.change(screen.getByLabelText(/jumlah tanggungan/i), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText(/kepemilikan rumah/i), { target: { value: 'Kontrak' } });
    fireEvent.change(screen.getByLabelText(/daya listrik/i), { target: { value: '900 VA' } });
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    fireEvent.change(screen.getByLabelText(/uraian kebutuhan/i), { target: { value: 'Bantuan sekolah' } });
    fireEvent.change(screen.getByLabelText(/nama penerima manfaat/i), { target: { value: 'Siti' } });
    fireEvent.change(screen.getByLabelText(/sub-program bantuan/i), { target: { value: 'Biaya SPP Sekolah' } });
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    fireEvent.change(screen.getByLabelText(/unggah ktp/i), { target: { files: [new File(['ktp'], 'ktp.jpg', { type: 'image/jpeg' })] } });
    fireEvent.change(screen.getByLabelText(/unggah kartu keluarga/i), { target: { files: [new File(['kk'], 'kk.jpg', { type: 'image/jpeg' })] } });
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/lengkapi jenis penerima, bank, nomor rekening/i);
    expect(screen.getByRole('heading', { name: /^dokumen$/i })).toBeInTheDocument();
    expect(submitPublicApplication).not.toHaveBeenCalled();
  });

  it('rejects attachments larger than 5 MB before proceeding', async () => {
    render(<PublicApplicationForm />);
    fireEvent.change(screen.getByLabelText(/nama lengkap/i), { target: { value: 'Siti Aminah' } });
    fireEvent.change(screen.getByLabelText(/^nik/i), { target: { value: '3671012345678901' } });
    fireEvent.change(screen.getByLabelText(/nomor kartu keluarga/i), { target: { value: '3671012345678902' } });
    fireEvent.change(screen.getByLabelText(/whatsapp/i), { target: { value: '081234567890' } });
    fireEvent.change(screen.getByLabelText(/pernah mengajukan sebelumnya/i), { target: { value: 'Tidak' } });
    fireEvent.change(screen.getByLabelText(/desil/i), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    fireEvent.change(screen.getByLabelText(/alamat domisili/i), { target: { value: 'Jalan Melati 1' } });
    fireEvent.change(screen.getByLabelText(/kelurahan/i), { target: { value: 'Sukarasa' } });
    fireEvent.change(screen.getByLabelText(/penghasilan bulanan/i), { target: { value: '1000000' } });
    fireEvent.change(screen.getByLabelText(/kepemilikan rumah/i), { target: { value: 'Kontrak' } });
    fireEvent.change(screen.getByLabelText(/daya listrik/i), { target: { value: '900 VA' } });
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    fireEvent.change(screen.getByLabelText(/uraian kebutuhan/i), { target: { value: 'Bantuan biaya sekolah' } });
    fireEvent.change(screen.getByLabelText(/nama penerima manfaat/i), { target: { value: 'Siti Aminah' } });
    fireEvent.change(screen.getByLabelText(/sub-program bantuan/i), { target: { value: 'Biaya SPP Sekolah' } });
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    const oversized = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'besar.pdf', { type: 'application/pdf' });
    fireEvent.change(screen.getByLabelText(/unggah ktp/i), { target: { files: [oversized] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(/besar\.pdf.*melebihi batas 5 mb/i);
    expect(submitPublicApplication).not.toHaveBeenCalled();
  });

  it('downloads a letter populated from the latest draft values', async () => {
    const createObjectURL = vi.fn(() => 'blob:letter');
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    render(<PublicApplicationForm />);
    fireEvent.change(screen.getByLabelText(/nama lengkap/i), { target: { value: 'Siti Aminah' } });
    fireEvent.change(screen.getByLabelText(/nomor kartu keluarga/i), { target: { value: '3671012345678902' } });
    fireEvent.change(screen.getByLabelText(/^nik/i), { target: { value: '3671012345678901' } });
    fireEvent.change(screen.getByLabelText(/whatsapp/i), { target: { value: '081234567890' } });
    fireEvent.change(screen.getByLabelText(/pernah mengajukan sebelumnya/i), { target: { value: 'Tidak' } });
    fireEvent.change(screen.getByLabelText(/desil/i), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    fireEvent.change(screen.getByLabelText(/alamat domisili/i), { target: { value: 'Jl. Melati 1' } });
    fireEvent.change(screen.getByLabelText(/kelurahan/i), { target: { value: 'Sukarasa' } });
    fireEvent.change(screen.getByLabelText(/penghasilan bulanan/i), { target: { value: '1000000' } });
    fireEvent.change(screen.getByLabelText(/kepemilikan rumah/i), { target: { value: 'Kontrak' } });
    fireEvent.change(screen.getByLabelText(/daya listrik/i), { target: { value: '900 VA' } });
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    fireEvent.change(screen.getByLabelText(/uraian kebutuhan/i), { target: { value: 'Biaya sekolah' } });
    fireEvent.change(screen.getByLabelText(/usulan anggaran/i), { target: { value: '1500000' } });
    fireEvent.change(screen.getByLabelText(/deskripsi kondisi ekonomi/i), { target: { value: 'Penghasilan tidak tetap' } });
    fireEvent.click(screen.getByRole('button', { name: /unduh surat permohonan/i }));
    expect(await screen.findByRole('button', { name: /unduh surat permohonan/i })).toBeInTheDocument();
    expect(downloadSuratPermohonan).toHaveBeenCalledWith(expect.objectContaining({ name: 'Siti Aminah', address: 'Jl. Melati 1', request_title: 'Biaya sekolah', proposed_amount: '1500000', notes: 'Penghasilan tidak tetap' }));
    expect(click).toHaveBeenCalled();
  });

  it('rejects invalid individual identity numbers', () => {
    render(<PublicApplicationForm />);
    fireEvent.change(screen.getByLabelText(/nama lengkap/i), { target: { value: 'Siti Aminah' } });
    fireEvent.change(screen.getByLabelText(/^nik/i), { target: { value: '123' } });
    fireEvent.change(screen.getByLabelText(/nomor kartu keluarga/i), { target: { value: '3671012345678902' } });
    fireEvent.change(screen.getByLabelText(/whatsapp/i), { target: { value: '081234567890' } });
    fireEvent.click(screen.getByRole('button', { name: /lanjut/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/nik harus terdiri dari 16 digit/i);
    expect(submitPublicApplication).not.toHaveBeenCalled();
  });
});
