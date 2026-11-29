/**
 * Offline-First PWA Survey Queue & Resilient Synchronizer
 * Empowers BAZNAS field surveyors to record and validate 18-point assessments
 * even in zero-connectivity / blank-spot areas, with automated background sync
 * and optimistic offline cache management.
 */

export interface QueuedAssessment {
  mustahikId: string | number;
  payload: Record<string, unknown>;
  queuedAt: string;
  status: 'pending' | 'syncing' | 'synced' | 'failed';
  retryCount: number;
  lastError?: string;
}

const STORAGE_KEY_PREFIX = 'baznas_offline_survey_v2_';
const QUEUE_INDEX_KEY = 'baznas_offline_survey_queue_index';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
}

function getQueueIndex(): string[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(QUEUE_INDEX_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setQueueIndex(index: string[]): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(QUEUE_INDEX_KEY, JSON.stringify(Array.from(new Set(index))));
  } catch {
    // quota exceeded or private mode
  }
}

export function saveOfflineAssessment(
  mustahikId: string | number,
  payload: Record<string, unknown>
): QueuedAssessment {
  const item: QueuedAssessment = {
    mustahikId,
    payload,
    queuedAt: new Date().toISOString(),
    status: 'pending',
    retryCount: 0,
  };

  if (isBrowser()) {
    try {
      const key = `${STORAGE_KEY_PREFIX}${mustahikId}`;
      localStorage.setItem(key, JSON.stringify(item));
      const idx = getQueueIndex();
      if (!idx.includes(String(mustahikId))) {
        idx.push(String(mustahikId));
        setQueueIndex(idx);
      }
    } catch {
      // safe fallback
    }
  }

  return item;
}

export function getOfflineAssessment(mustahikId: string | number): QueuedAssessment | null {
  if (!isBrowser()) return null;
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${mustahikId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function removeOfflineAssessment(mustahikId: string | number): void {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}${mustahikId}`);
    const idx = getQueueIndex().filter((id) => id !== String(mustahikId));
    setQueueIndex(idx);
  } catch {
    // ignore
  }
}

export function getPendingOfflineCount(): number {
  return getQueueIndex().length;
}

export async function flushOfflineQueue(
  syncHandler: (mustahikId: string | number, payload: Record<string, unknown>) => Promise<boolean>
): Promise<{ synced: number; failed: number }> {
  if (!isBrowser() || !navigator.onLine) {
    return { synced: 0, failed: 0 };
  }

  const ids = getQueueIndex();
  let synced = 0;
  let failed = 0;

  for (const id of ids) {
    const item = getOfflineAssessment(id);
    if (!item) {
      removeOfflineAssessment(id);
      continue;
    }

    try {
      item.status = 'syncing';
      const success = await syncHandler(item.mustahikId, item.payload);
      if (success) {
        removeOfflineAssessment(id);
        synced++;
      } else {
        item.status = 'failed';
        item.retryCount = (item.retryCount || 0) + 1;
        item.lastError = 'Server menolak sinkronisasi';
        localStorage.setItem(`${STORAGE_KEY_PREFIX}${id}`, JSON.stringify(item));
        failed++;
      }
    } catch (err: unknown) {
      item.status = 'failed';
      item.retryCount = (item.retryCount || 0) + 1;
      item.lastError = err instanceof Error ? err.message : 'Koneksi terputus saat sinkronisasi';
      localStorage.setItem(`${STORAGE_KEY_PREFIX}${id}`, JSON.stringify(item));
      failed++;
    }
  }

  return { synced, failed };
}
