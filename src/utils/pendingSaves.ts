// Solves the server refused, kept in this browser until a retry gets them
// in. A failed save used to be only a console message: for weeks every live
// save failed and nobody noticed. Per account, so a shared PC never retries
// one student's solves into another's account.

const PREFIX = 'pyquests_pending_solves_';
export const PENDING_SAVES_EVENT = 'pyquests-pending-saves-change';

export function readPending(userId: string): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(PREFIX + userId) || '[]');
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function write(userId: string, ids: string[]) {
  try {
    if (ids.length) localStorage.setItem(PREFIX + userId, JSON.stringify(ids));
    else localStorage.removeItem(PREFIX + userId);
  } catch {
    // Storage blocked: the retry lasts as long as this page.
  }
  window.dispatchEvent(new Event(PENDING_SAVES_EVENT));
}

export function addPending(userId: string, problemId: string): void {
  const ids = readPending(userId);
  if (!ids.includes(problemId)) write(userId, [...ids, problemId]);
}

export function removePending(userId: string, problemIds: string[]): void {
  const ids = readPending(userId);
  const next = ids.filter((id) => !problemIds.includes(id));
  if (next.length !== ids.length) write(userId, next);
}
