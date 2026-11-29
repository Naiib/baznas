import { describe, it, expect } from 'vitest';
import { compressImageFile } from './image-optimizer';

describe('image-optimizer', () => {
  it('passes non-image files such as PDF without modification', async () => {
    const pdfBlob = new Blob(['%PDF-1.4 mock content'], { type: 'application/pdf' });
    const pdfFile = new File([pdfBlob], 'surat-rekomendasi.pdf', { type: 'application/pdf' });

    const result = await compressImageFile(pdfFile);
    expect(result).toBe(pdfFile);
    expect(result.name).toBe('surat-rekomendasi.pdf');
    expect(result.type).toBe('application/pdf');
  });

  it('passes through small images without recompression', async () => {
    const smallBlob = new Blob(['small image bytes'], { type: 'image/jpeg' });
    const smallFile = new File([smallBlob], 'foto-kecil.jpg', { type: 'image/jpeg' });

    const result = await compressImageFile(smallFile);
    expect(result).toBe(smallFile);
  });
});
