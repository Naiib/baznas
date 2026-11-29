'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { api } from '@/lib/api/client';
import type { MustahikChangeEvent } from '@/lib/api/types';

export function MustahikChangeHistory({ mustahikId }: { mustahikId: number | string }) {
  const [events, setEvents] = useState<MustahikChangeEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.resolve().then(() => api.getMustahikChanges(mustahikId))
      .then((response) => { if (active) setEvents(response.data || []); })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Riwayat perubahan tidak dapat dimuat.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [mustahikId]);

  if (loading) return <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-600"><Loader2 className="size-4 animate-spin" aria-hidden="true" />Memuat riwayat perubahan…</div>;
  if (error) return <div role="alert" className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />Riwayat perubahan tidak dapat dimuat: {error}</div>;
  if (!events.length) return <p className="rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">Belum ada perubahan profil yang tercatat.</p>;

  return (
    <section aria-label="Riwayat perubahan data Mustahik" className="space-y-3">
      {events.map((event) => (
        <article key={event.id} className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
            <h3 className="text-sm font-bold text-slate-900">{event.field_name}</h3>
            <time dateTime={event.created_at} className="text-xs text-slate-500">
              {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(event.created_at))}
            </time>
          </div>
          <p className="mt-2 break-words text-sm text-slate-700">
            <span className="text-slate-500">{event.old_value ?? 'Kosong'}</span>
            <span className="mx-2 text-slate-400" aria-hidden="true">→</span>
            <span className="font-semibold">{event.new_value ?? 'Kosong'}</span>
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Diubah oleh {event.actor_id ?? 'Pengguna tidak diketahui'}
            {event.actor_role ? ` · ${event.actor_role}` : ''}
            {event.actor_division ? ` · ${event.actor_division}` : ''}
          </p>
        </article>
      ))}
    </section>
  );
}
