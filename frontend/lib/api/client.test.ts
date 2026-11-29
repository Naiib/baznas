import { describe, it, expect, beforeEach, vi } from 'vitest';
import { api, apiFetch, ApiError } from './client';

describe('apiFetch client', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('normalizes path and sends json headers', async () => {
    const mockResponse = { success: true, data: { count: 10 } };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => mockResponse,
    });

    const res = await apiFetch('/api/test');
    expect(res).toEqual(mockResponse);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/test'),
      expect.objectContaining({
        headers: expect.any(Headers),
      })
    );
  });

  it('sends bearer auth for notifications using the saved browser session', async () => {
    localStorage.setItem('baznas_auth_token', 'session-token');
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ success: true, data: [] }),
    });

    await api.getNotifications();

    const [, request] = vi.mocked(global.fetch).mock.calls[0]!;
    expect(request?.headers).toBeInstanceOf(Headers);
    expect((request?.headers as Headers).get('Authorization')).toBe('Bearer session-token');
    expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/api/notifications'), expect.any(Object));
  });

  it('throws ApiError with normalized message on non-2xx response', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ success: false, message: 'Resource not found' }),
    });

    await expect(apiFetch('/api/notfound')).rejects.toThrow(ApiError);
  });

  it('submits a public application as multipart form data', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ success: true, data: { id: 44, file_no: 'BAZ.KT-2-PK-261011-0044', registration_code: 'BAZ.KT-2-PK-261011-0044' } }),
    });

    const payload = new FormData();
    payload.append('name', 'Siti Aminah');
    await api.submitPublicApplication(payload);
    await expect(api.submitPublicApplication(payload)).resolves.toMatchObject({ data: { registration_code: 'BAZ.KT-2-PK-261011-0044' } });

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/public/pengajuan'),
      expect.objectContaining({ method: 'POST', body: payload })
    );
  });

  it('downloads a public application letter as a PDF blob', async () => {
    const pdf = new Blob(['pdf'], { type: 'application/pdf' });
    global.fetch = vi.fn().mockResolvedValue({ ok: true, blob: async () => pdf });

    const payload = { applicant_status: 'Perorangan' as const, name: 'Siti Aminah', address: 'Jl. Melati', request_title: 'Biaya sekolah' };
    await expect(api.downloadSuratPermohonan(payload)).resolves.toBe(pdf);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/public/surat-permohonan'),
      expect.objectContaining({ method: 'POST', body: JSON.stringify(payload) })
    );
  });

  it('encodes a public tracking query in the request URL', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ success: true, data: { mustahik: { name: 'Siti Aminah' } } }),
    });

    await api.trackPublicApplication('MST 2026/1');

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/public/lacak/MST%202026%2F1'),
      expect.anything()
    );
  });

  it('uses public completeness and multipart PATCH endpoints', async () => {
    global.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, headers: new Headers({ 'content-type': 'application/json' }), json: async () => ({ success: true, data: { registration_code: 'BAZ.KT-2-PK-261011-0001', file_no: 'BAZ.KT-2-PK-261011-0001', status: 'Diajukan', missing_documents: ['surat_permohonan'], complete: false } }) })
      .mockResolvedValueOnce({ ok: true, headers: new Headers({ 'content-type': 'application/json' }), json: async () => ({ success: true, data: { registration_code: 'BAZ.KT-2-PK-261011-0001', updated: [], uploaded_count: 1 } }) });
    const code = 'BAZ.KT-2-PK-261011-0001';
    const state = await api.getPublicApplicationCompleteness(code);
    expect(state.data?.missing_documents).toEqual(['surat_permohonan']);
    const form = new FormData(); form.append('surat_permohonan', new File(['pdf'], 'surat.pdf', { type: 'application/pdf' }));
    await api.uploadPublicApplicationUpdate(code, form);
    expect(global.fetch).toHaveBeenNthCalledWith(1, expect.stringContaining(`/api/public/permohonan/status-kelengkapan/${code}`), expect.anything());
    expect(global.fetch).toHaveBeenNthCalledWith(2, expect.stringContaining(`/api/public/permohonan/update/${code}`), expect.objectContaining({ method: 'PATCH', body: form }));
  });

  it('requests the transaction journal with supplied filters', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ success: true, data: [] }),
    });

    await api.getPenyaluranTransactions({ status: 'Penyaluran Selesai' });

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/penyaluran/transaksi?status=Penyaluran+Selesai'),
      expect.anything()
    );
  });

  it('uses the master-data endpoint for operational configuration', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ success: true, data: [] }),
    });

    await api.getMasterData({ category: 'program' });

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/penyaluran/master-data?category=program'),
      expect.anything()
    );
  });

  it('requests active master options for the public application form', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ success: true, data: [] }),
    });

    await api.getPublicMasterData('program');

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/public/master-data?category=program'),
      expect.anything()
    );
  });

  it('requests immutable approval history for one mustahik', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ success: true, data: [] }),
    });

    await api.getApprovalDecisions(12);

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/mustahik/12/approvals'),
      expect.anything()
    );
  });

  it('normalizes the top-level auth me response into the user object', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        success: true,
        user: { id: 7, name: 'Admin', email: 'admin@example.test', role: 'admin', level: 'ADMIN' },
      }),
    });

    await expect(api.getMe()).resolves.toEqual({
      success: true,
      user: { id: 7, name: 'Admin', email: 'admin@example.test', role: 'admin', level: 'ADMIN' },
    });
  });

  it('uses the paginated mustahik change and official desil reference endpoints', async () => {
    global.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, headers: new Headers({ 'content-type': 'application/json' }), json: async () => ({ success: true, data: [], pagination: { limit: 25, offset: 50, total: 50 } }) })
      .mockResolvedValueOnce({ ok: true, headers: new Headers({ 'content-type': 'application/json' }), json: async () => ({ success: true, data: { min: 1, max: 10, verification_url: 'https://cekbansos.kemensos.go.id/' } }) });

    await api.getMustahikChanges('case/12', 25, 50);
    await api.getDesilReference();

    expect(global.fetch).toHaveBeenNthCalledWith(1, expect.stringContaining('/api/mustahik/case%2F12/changes?limit=25&offset=50'), expect.anything());
    expect(global.fetch).toHaveBeenNthCalledWith(2, expect.stringContaining('/api/desil/reference'), expect.anything());
  });
});
