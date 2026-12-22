// What a student had typed into a problem's editor, kept in this browser so
// a refresh, a next/prev click, an update reload or an idle logout doesn't
// throw it away. The editor used to start from initialCode every time.
//
// One key per account ('guest' when signed out), holding every problem's
// draft, so AuthContext's per-account cleanup (SCOPED_KEY_PREFIXES) covers it
// like any other key. Never sent to the server.

export const DRAFT_KEY_PREFIX = 'pyquests_code_drafts_';

// Oldest drafts go first past this. 505 problems exist, but nobody needs
// their 101st most recent unfinished attempt badly enough to fill storage.
export const MAX_DRAFTS = 100;

// A pasted megabyte isn't a draft worth keeping, and could push other keys
// over the storage quota.
export const MAX_DRAFT_CHARS = 50_000;

interface DraftEntry {
  code: string;
  savedAt: number;
}

type DraftMap = Record<string, DraftEntry>;

function read(scope: string): DraftMap {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(DRAFT_KEY_PREFIX + scope) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: DraftMap = {};
    for (const [id, v] of Object.entries(parsed as Record<string, unknown>)) {
      const e = v as Partial<DraftEntry> | null;
      if (e && typeof e.code === 'string' && typeof e.savedAt === 'number') out[id] = { code: e.code, savedAt: e.savedAt };
    }
    return out;
  } catch {
    return {};
  }
}

function write(scope: string, map: DraftMap) {
  try {
    if (Object.keys(map).length) localStorage.setItem(DRAFT_KEY_PREFIX + scope, JSON.stringify(map));
    else localStorage.removeItem(DRAFT_KEY_PREFIX + scope);
  } catch {
    // Storage blocked or full: the draft lasts as long as this page.
  }
}

/** The saved draft for this problem, or null if there is none. */
export function loadDraft(scope: string, problemId: string): string | null {
  return read(scope)[problemId]?.code ?? null;
}

/**
 * Saves the editor's contents. Code identical to the starter (or empty) is
 * not a draft -- it removes the entry, so 초기화 leaves nothing behind.
 */
export function saveDraft(scope: string, problemId: string, code: string, initialCode: string, now = Date.now()): void {
  const map = read(scope);
  if (code === initialCode || code.trim() === '' || code.length > MAX_DRAFT_CHARS) {
    if (!(problemId in map)) return;
    delete map[problemId];
    write(scope, map);
    return;
  }
  if (map[problemId]?.code === code) return;
  map[problemId] = { code, savedAt: now };
  const ids = Object.keys(map);
  if (ids.length > MAX_DRAFTS) {
    ids
      .sort((a, b) => map[a].savedAt - map[b].savedAt)
      .slice(0, ids.length - MAX_DRAFTS)
      .forEach((id) => delete map[id]);
  }
  write(scope, map);
}

export function clearDraft(scope: string, problemId: string): void {
  const map = read(scope);
  if (!(problemId in map)) return;
  delete map[problemId];
  write(scope, map);
}
