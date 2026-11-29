import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  saveOfflineAssessment,
  getOfflineAssessment,
  removeOfflineAssessment,
  getPendingOfflineCount,
  flushOfflineQueue,
} from './offline-survey-queue';

describe('offline-survey-queue', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('queues an offline assessment and increments pending count', () => {
    saveOfflineAssessment(101, { notes: 'Survey lapangan offline', family_size: 4 });
    expect(getPendingOfflineCount()).toBe(1);

    const queued = getOfflineAssessment(101);
    expect(queued).not.toBeNull();
    expect(queued?.mustahikId).toBe(101);
    expect(queued?.payload.family_size).toBe(4);
  });

  it('removes offline assessment after synchronization', () => {
    saveOfflineAssessment(102, { notes: 'Survey offline' });
    expect(getPendingOfflineCount()).toBe(1);

    removeOfflineAssessment(102);
    expect(getPendingOfflineCount()).toBe(0);
    expect(getOfflineAssessment(102)).toBeNull();
  });

  it('flushes offline queue when online and sync succeeds', async () => {
    saveOfflineAssessment(201, { notes: 'Data 1' });
    saveOfflineAssessment(202, { notes: 'Data 2' });
    expect(getPendingOfflineCount()).toBe(2);

    const mockSync = vi.fn().mockResolvedValue(true);
    const result = await flushOfflineQueue(mockSync);

    expect(result.synced).toBe(2);
    expect(result.failed).toBe(0);
    expect(getPendingOfflineCount()).toBe(0);
    expect(mockSync).toHaveBeenCalledTimes(2);
  });
});
