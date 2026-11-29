import { canAccessActor, normalizeAccessActor, type AccessActor } from './access';

/** The switcher is navigation only; both destinations must already be permitted by the session claims. */
export function canReviewBothModules(user: AccessActor | null | undefined): boolean {
  if (!user) return false;
  const actor = normalizeAccessActor(user);
  if (actor.isAdmin || actor.isPimpinan || actor.isAudit) {
    return true;
  }
  return canAccessActor(user, ['admin', 'penyaluran'])
    && canAccessActor(user, ['admin', 'penerimaan']);
}
