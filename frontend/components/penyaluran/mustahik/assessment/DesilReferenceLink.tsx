'use client';

import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { api } from '@/lib/api/client';

const OFFICIAL_HOST = 'cekbansos.kemensos.go.id';

export function DesilReferenceLink() {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => api.getDesilReference())
      .then((response) => {
        const value = response.data?.verification_url;
        try {
          const parsed = new URL(value || '');
          if (active && parsed.protocol === 'https:' && parsed.hostname === OFFICIAL_HOST) setUrl(parsed.toString());
        } catch { /* Keep the link hidden unless the API returns the verified official host. */ }
      })
      .catch(() => { if (active) setUrl(null); });
    return () => { active = false; };
  }, []);

  if (!url) return null;
  return (
    <p className="mt-3 text-sm text-slate-700">
      Verifikasi desil melalui{' '}
      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-emerald-800 underline underline-offset-2 hover:text-emerald-950">
        portal resmi Kemensos <ExternalLink className="size-3.5" aria-hidden="true" />
      </a>.
    </p>
  );
}
