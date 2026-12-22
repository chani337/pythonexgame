import { createContext, useContext, useState, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import {
  supabase,
  isSupabaseConfigured,
  clearSharedComputerMode,
  isSharedComputerMode,
  purgeAuthTokens,
  setSharedComputerMode,
} from '../lib/supabase';
import { useIdleLogout, clearIdleTimer, IDLE_LIMIT_MS } from '../hooks/useIdleLogout';
import type { User, Session } from '@supabase/supabase-js';
import { isProfaneOrForbidden } from '../utils/profanityFilter';
import { LEGAL_VERSION } from '../data/legal';
import { authErrorKo } from '../utils/authErrors';
import { problems } from '../data/problems';
import { totalXp } from '../utils/levels';
import { addPending, PENDING_SAVES_EVENT, readPending, removePending } from '../utils/pendingSaves';
import {
  clearGuestWardrobe,
  mergeWardrobes,
  readGuestWardrobeRaw,
  readStoredWardrobe,
  sameWardrobe,
  sanitizePublicEquipped,
  sanitizeWardrobe,
  writeStoredWardrobe,
} from '../utils/petWardrobe';
import type { EquippedWardrobe, StoredWardrobe } from '../utils/petWardrobe';

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  streak: number;
  last_solved_date: string | null;
  sandbox_runs: number;
  solvedCount?: number;
  // Both are server-owned (migrations 001/002): write-protected by the
  // profiles_protect_stats trigger, so the client only ever reads them.
  // `hidden` keeps an account out of the public leaderboard and activity
  // feed; `is_admin` grants support-board moderation and the admin
  // dashboard. These replaced a hardcoded ADMIN_USER_ID and a hardcoded
  // list of test-account UUIDs that sat in a public repository.
  hidden?: boolean;
  is_admin?: boolean;
  // Equipped title and name color (src/utils/cosmetics.ts). The client may
  // write these, but a trigger refuses any the user's XP hasn't unlocked.
  title_id?: string | null;
  name_color?: string | null;
  avatar_equipped?: EquippedWardrobe | null;
  avatar_wardrobe?: StoredWardrobe | null;
}

export interface LeaderboardUser {
  id: string;
  display_name: string;
  email: string;
  streak: number;
  solved_count: number;
  // What the row is ranked by: total XP on the overall tab, that language's
  // or week's XP on the others. Optional because the cached leaderboard from
  // before XP existed has none.
  xp?: number;
  // Total XP, for the tier beside the name, when xp is only a slice of it.
  tier_xp?: number;
  title_id?: string | null;
  name_color?: string | null;
  avatar_equipped?: EquippedWardrobe | null;
}

export interface ActivityEvent {
  id: string; // `${displayName}_${problemId}_${solvedAt}` -- stable per solve, and user_id is no longer exposed
  displayName: string;
  problemTitle: string;
  insertedAt: number;
}

// One row of public.recent_activity_public: the last 50 solves with a
// display name already joined on and hidden accounts filtered out. Replaces
// reading user_solved_problems directly, which needed a public SELECT policy
// on that table and let anyone enumerate who solved what.
interface RecentActivityRow {
  problem_id: string;
  solved_at: string;
  display_name: string | null;
}

const PROBLEM_TITLE_BY_ID = new Map(problems.map((p) => [p.id, p.title]));

// Used to drop stale ids out of a guest's localStorage before writing them.
// Migration 001 validates problem_id on insert, and one unknown id aborts the
// whole statement -- so filtering here is what keeps a single retired problem
// from costing someone their entire merge.
const KNOWN_PROBLEM_IDS = new Set(problems.map((p) => p.id));

/** Outcome of merging guest progress into an account on login. */
export interface GuestMergeResult {
  /** Problems newly saved to the account by this merge. */
  mergedSolved: number;
  /** Ids dropped because they are no longer in the problem set. */
  skippedSolved: number;
  /** True when the solve merge failed; guest keys are kept for a retry. */
  failed: boolean;
}
const MAX_RECENT_ACTIVITY = 15;

// Every per-account localStorage key this app writes, keyed by the prefix
// before the trailing user id / 'guest' suffix.
const SCOPED_KEY_PREFIXES = [
  'pyquests_solved_ids_',
  'pyquests_streak_',
  'pyquests_last_solved_date_',
  'pyquests_sandbox_runs_',
  'pyquests_review_ids_',
  'pyquests_read_chapters_',
  'pyquests_docs_quiz_answers_',
  'pyquests_display_name_',
  'pyquests_solve_days_',
  'pyquests_snowball_best_',
  'pyquests_avatar_wardrobe_',
  'pyquests_pet_name_',
  'pyquests_pet_element_',
  'pyquests_code_drafts_',
];

// Sign-up consent waiting out a Google redirect (sessionStorage; see recordPendingConsent).
const CONSENT_KEY = 'pyquests_terms_consent';

// Scoped keys with no server copy: kept on logout unless the computer is shared.
// (purgeOtherAccountsLocalStorage still removes them when someone else logs in.)
// Editor drafts too: deleting someone's half-written code because they logged
// out would destroy their work.
const DEVICE_ONLY_PREFIXES = ['pyquests_pet_name_', 'pyquests_pet_element_', 'pyquests_code_drafts_'];

// On a shared/public computer, whoever logged in before us (or forgot to
// log out) otherwise leaves their solved-problem history sitting in this
// browser's localStorage forever. Call this on every login/logout so the
// only account data left behind is whoever is active right now (or none,
// once everyone's logged out) -- not a trail of every account that ever
// touched this browser.
function purgeOtherAccountsLocalStorage(keepId: string) {
  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    const prefix = SCOPED_KEY_PREFIXES.find((p) => key.startsWith(p));
    if (!prefix) continue;
    const suffix = key.slice(prefix.length);
    if (suffix !== keepId && suffix !== 'guest') {
      keysToRemove.push(key);
    }
  }
  keysToRemove.forEach((k) => localStorage.removeItem(k));
}

// Logout cleanup. purgeOtherAccountsLocalStorage above only removes *other*
// accounts' keys, because the signed-in user's own cache is what makes the
// app work offline. On logout that reasoning inverts: the account is leaving,
// and on a shared computer its solved-problem history, streak and display
// name should not be sitting in the browser for whoever sits down next.
//
// Guest keys (`..._guest`) are deliberately left alone -- see below.
function purgeSignedOutAccountLocalStorage(userId: string | null, sharedSession: boolean) {
  if (userId) {
    SCOPED_KEY_PREFIXES.forEach((prefix) => {
      // The pet's name and chosen track exist only in this browser. On a
      // personal device they have to survive a logout (idle ones included);
      // on a shared one they go like everything else.
      if (!sharedSession && DEVICE_ONLY_PREFIXES.includes(prefix)) return;
      localStorage.removeItem(prefix + userId);
    });
  }

  // The cached leaderboard holds other users' display names and scores. It is
  // public data, but it is also the only thing that would still render a
  // populated ranking after a logout, which reads as "still signed in".
  localStorage.removeItem('pyquests_cached_leaderboard');

  // These two exist so the leaderboard can still highlight "me" while the
  // session is being restored. Left behind, they make the *previous* student's
  // row light up as the current visitor's -- and the email one is a stored
  // email address with no other purpose once its owner has logged out.
  localStorage.removeItem('pyquests_last_user_id');
  localStorage.removeItem('pyquests_last_user_email');

  // Supabase's own token, from whichever store it ended up in. signOut()
  // normally removes it via the storage adapter; this covers a signOut that
  // failed because the network was down, where the local session has to end
  // regardless of what the server thinks.
  purgeAuthTokens();

  // The sandbox editor's contents are one unscoped key shared by every
  // account and guest on this browser, so it is also the next person's view
  // of whatever the last person was writing. Only cleared in shared-computer
  // mode: on a personal machine, wiping someone's draft because they logged
  // out would be destroying their work, and there the privacy case is moot.
  if (sharedSession) {
    localStorage.removeItem('pyquests_sandbox_code');
  }

  // Cache Storage is intentionally untouched. Every runtimeCaching route in
  // vite.config.ts matches a static asset (Pyodide core, sql.js, Google
  // Fonts) -- there is no Supabase route and no personalized response in
  // there, so clearing it would cost the next user a 13MB Pyodide download to
  // delete nothing. verify:shared-pc asserts that this stays true.
}

// ADMIN_EMAIL / ADMIN_USER_ID and the EXCLUDED_LEADERBOARD_IDS list used to
// live here. They named the exact account worth attacking (plus two test
// accounts) in a public repository, and changing who the admin is meant
// editing three RLS policies as well as three source files.
//
// Both are database flags now -- profiles.is_admin and profiles.hidden,
// write-protected server-side (migrations 001/002). Read them off `profile`.
// The leaderboard and activity-feed views filter `hidden` themselves, so
// nothing client-side has to maintain an exclusion list any more.

// Five fake accounts (알고리즘마스터, 코드파이썬, ... @pyquests.io) used to be
// seeded here as a placeholder leaderboard. Nothing imported them -- both
// read paths below filter any id starting with 'default-runner-' -- so they
// rendered nowhere while sitting in a public repository looking like the
// ranking was padded. Removed.
//
// The two filters stay: a returning visitor's pyquests_cached_leaderboard may
// still hold those rows from an older build, and that cache is read before any
// network request.

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  isConfigured: boolean;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  /** Which form the login modal opens on. */
  authModalMode: 'login' | 'signup';
  /** Open the login modal on the login or the sign-up form. */
  openAuthModal: (mode: 'login' | 'signup') => void;
  leaderboard: LeaderboardUser[];
  refreshLeaderboard: () => Promise<void>;
  recentActivity: ActivityEvent[];
  /** needsConfirm: the account exists but has no session until the emailed link is clicked. */
  signUp: (email: string, password: string, displayName: string, sharedComputer?: boolean) => Promise<{ error: any; needsConfirm?: boolean }>;
  signIn: (email: string, password: string, sharedComputer?: boolean) => Promise<{ error: any }>;
  /** consented: agreed on the sign-up form (recorded once Google sends the user back). */
  signInWithGoogle: (sharedComputer?: boolean, consented?: boolean) => Promise<{ error: any }>;
  /** Signed in, but the account has no record of agreeing to the current terms (ConsentGate). */
  needsConsent: boolean;
  acceptTerms: () => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  /** True after the 60-minute inactivity timer signed the user out. */
  idleLoggedOut: boolean;
  clearIdleLoggedOut: () => void;
  /** Minutes of inactivity before the session ends, for the UI to quote. */
  idleLimitMinutes: number;
  syncSolvedToSupabase: (problemId: string) => Promise<void>;
  syncSandboxRunsToSupabase: (sandboxRuns: number) => Promise<void>;
  /** Non-null right after a login that moved guest progress into the account. */
  guestMergeResult: GuestMergeResult | null;
  clearGuestMergeResult: () => void;
  fetchUserSolvedIds: () => Promise<string[]>;
  syncReadChapterToSupabase: (chapterId: string, isRead: boolean) => Promise<void>;
  fetchUserReadChapterIds: () => Promise<string[]>;
  syncReviewProblemToSupabase: (problemId: string, isInReview: boolean) => Promise<void>;
  fetchUserReviewProblemIds: () => Promise<string[]>;
  syncQuizAnswerToSupabase: (chapterId: string, questionIndex: number, answerIndex: number) => Promise<void>;
  fetchUserQuizAnswers: () => Promise<Record<string, number>>;
  updateDisplayName: (newDisplayName: string) => Promise<{ error?: any }>;
  // Equip a title / name color (null to take it off). Logged-in users only.
  updateCosmetics: (changes: { title_id?: string | null; name_color?: string | null }) => Promise<{ error?: string }>;
  // Persist wardrobe + equipped outfit locally and sync to Supabase Auth & profiles.
  syncAvatarWardrobe: (wardrobe: StoredWardrobe) => Promise<void>;
  // First wrong pick on a quiz problem: in the 대항전 only a quiz answered
  // right first time counts. Logged-in users only; repeats are ignored.
  logQuizMiss: (problemId: string) => void;
  // First look at a problem's answer code, for the teacher's roster.
  logAnswerView: (problemId: string) => void;
  /** Solves this browser couldn't save yet; retried every 30 s and when back online. */
  pendingSaveCount: number;
  retryPendingSaves: () => Promise<void>;
}

// Fired after a solve is saved, so anything showing server totals (the
// 대항전 board) can refetch.
export const SOLVED_SAVED_EVENT = 'pyquests-solved-saved';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');
  const openAuthModal = (mode: 'login' | 'signup') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };
  const [recentActivity, setRecentActivity] = useState<ActivityEvent[]>([]);
  const lastSeenSolvedAtRef = useRef<string>(new Date().toISOString());

  // Result of the guest-progress merge, so a screen can tell the user what was
  // saved. Cleared once acknowledged.
  const [guestMergeResult, setGuestMergeResult] = useState<GuestMergeResult | null>(null);
  // fetchProfile runs on every auth state change -- including token refresh
  // and returning to the tab -- so without this the merge would re-run and
  // re-announce itself all session. The RPC is idempotent, but
  // "23개를 저장했어요" popping up on every refresh is not acceptable.
  const mergedForUserRef = useRef<string | null>(null);

  // Set when the inactivity timer ended the session, so the app can explain
  // why the user is suddenly looking at a logged-out screen. Without this the
  // auto-logout is indistinguishable from the site breaking.
  const [idleLoggedOut, setIdleLoggedOut] = useState<boolean>(false);

  // Initialize leaderboard state with persistent local cache or empty array
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>(() => {
    const cached = localStorage.getItem('pyquests_cached_leaderboard');
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) return parsed.filter((u: any) => !u.id?.startsWith('default-runner-'));
      } catch (e) {
        console.error('Leaderboard cache parse error:', e);
      }
    }
    return [];
  });

  const updateLeaderboardState = (newList: LeaderboardUser[]) => {
    const realUsersOnly = (newList || []).filter((u) => !u.id?.startsWith('default-runner-'));
    setLeaderboard(realUsersOnly);
    localStorage.setItem('pyquests_cached_leaderboard', JSON.stringify(realUsersOnly));
  };

  // Fetch initial session & user profile
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        setIdleLoggedOut(false);
        localStorage.setItem('pyquests_last_user_id', session.user.id);
        if (session.user.email) {
          localStorage.setItem('pyquests_last_user_email', session.user.email);
        }
        purgeOtherAccountsLocalStorage(session.user.id);
        void recordPendingConsent(session.user);
        fetchProfile(session.user.id, session.user.email || '', session.user.user_metadata);
      } else {
        // Landing with no session: there is nothing left to restore, so the
        // "who was last here" hints have no job and shouldn't outlive the
        // session. This is the path a shared-mode tab-close takes -- the
        // session is gone but logout cleanup never ran.
        localStorage.removeItem('pyquests_last_user_id');
        localStorage.removeItem('pyquests_last_user_email');
        purgeOtherAccountsLocalStorage('guest');
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        setIdleLoggedOut(false);
        localStorage.setItem('pyquests_last_user_id', session.user.id);
        if (session.user.email) {
          localStorage.setItem('pyquests_last_user_email', session.user.email);
        }
        purgeOtherAccountsLocalStorage(session.user.id);
        void recordPendingConsent(session.user);
        fetchProfile(session.user.id, session.user.email || '', session.user.user_metadata);
      } else {
        // Landing with no session: there is nothing left to restore, so the
        // "who was last here" hints have no job and shouldn't outlive the
        // session. This is the path a shared-mode tab-close takes -- the
        // session is gone but logout cleanup never ran.
        localStorage.removeItem('pyquests_last_user_id');
        localStorage.removeItem('pyquests_last_user_email');
        purgeOtherAccountsLocalStorage('guest');
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch initial leaderboard & subscribe to Realtime DB changes
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    refreshLeaderboard();

    // Periodic 15-second auto refresh
    const intervalId = setInterval(() => {
      refreshLeaderboard();
    }, 15000);

    // The activity feed is poll-only. Realtime postgres_changes never
    // delivered on this project (channel reports SUBSCRIBED with matching
    // bindings, the write succeeds, no message ever arrives), and after
    // migration 001 an anonymous visitor can't SELECT user_solved_problems
    // at all -- the feed reads public.recent_activity_public instead, and a
    // view can't be a replication source. So there's nothing to fall back
    // to and the INSERT binding was removed rather than left as dead code.
    seedRecentActivity();
    const activityIntervalId = setInterval(() => {
      pollRecentActivity();
    }, 8000);

    // Supabase Realtime WebSocket subscription
    const channel = supabase
      .channel('public:realtime_leaderboard')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        refreshLeaderboard();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_solved_problems' }, () => {
        refreshLeaderboard();
      })
      .subscribe();

    return () => {
      clearInterval(intervalId);
      clearInterval(activityIntervalId);
      supabase.removeChannel(channel);
    };
  }, []);

  // Armed only while signed in. A guest has no session to end, and signing
  // them out would discard local progress they haven't saved anywhere yet.
  useIdleLogout(Boolean(user), () => {
    void signOut('idle');
  });

  const fetchProfile = async (
    userId: string,
    userEmail: string,
    userMeta?: Record<string, unknown>,
  ) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      // Wardrobe: this browser's copy (plus anything bought as a guest before
      // signing in) merged with the server's, newest outfit winning. The
      // merged copy is what's shown, and it's pushed back below whenever it
      // differs from the server -- e.g. after changes made offline.
      // user_metadata.pyquests_wardrobe is read only for accounts that saved
      // there before it was dropped.
      const guestWardrobeRaw = readGuestWardrobeRaw();
      const localWardrobe = guestWardrobeRaw
        ? mergeWardrobes(readStoredWardrobe(userId), guestWardrobeRaw)
        : readStoredWardrobe(userId);
      const remoteWardrobeRaw =
        (data as any)?.avatar_wardrobe ?? userMeta?.pyquests_wardrobe ?? null;
      const mergedWardrobe = mergeWardrobes(localWardrobe, remoteWardrobeRaw);
      writeStoredWardrobe(userId, mergedWardrobe);
      if (guestWardrobeRaw) clearGuestWardrobe();
      const wardrobeNeedsPush = !remoteWardrobeRaw || !sameWardrobe(mergedWardrobe, sanitizeWardrobe(remoteWardrobeRaw));

      if (error || !data) {
        // Upsert profile if missing or error
        const newProf: UserProfile = {
          id: userId,
          email: userEmail,
          display_name: userEmail.split('@')[0],
          streak: 0,
          last_solved_date: null,
          sandbox_runs: 0,
          avatar_equipped: mergedWardrobe.equipped,
          avatar_wardrobe: mergedWardrobe,
        };
        // streak / last_solved_date / solved_count are derived server-side
        // from user_solved_problems (migration 001) -- sending them is
        // ignored by the profiles_protect_stats trigger, so only write the
        // columns this client actually owns.
        await supabase.from('profiles').upsert(
          { id: userId, email: userEmail, display_name: newProf.display_name, sandbox_runs: 0 },
          { onConflict: 'id' }
        );
        setProfile(newProf);
      } else {
        setProfile({
          ...data,
          avatar_equipped: mergedWardrobe.equipped,
          avatar_wardrobe: mergedWardrobe,
        });
      }

      // Runs on both paths. It used to live only in the `else`, so a brand-new
      // signup -- which has no profile row yet and therefore takes the branch
      // above -- never merged at all: someone who solved problems as a guest
      // and then registered lost every one of them.
      if (mergedForUserRef.current !== userId) {
        mergedForUserRef.current = userId;
        const result = await mergeLocalStorageProgress(userId);
        if (result && (result.mergedSolved > 0 || result.failed)) {
          setGuestMergeResult(result);
        }
        if (result?.failed) {
          // Let the next login try again rather than pinning the failure.
          mergedForUserRef.current = null;
        }
      }
      // After the guest-solve merge, so the server's XP already covers
      // anything bought with it (the purchase check is server-side, 008).
      if (wardrobeNeedsPush) scheduleWardrobePush(0);
    } catch (err) {
      console.error('Fetch profile error:', err);
    } finally {
      setLoading(false);
      refreshLeaderboard();
    }
  };

  // Pushes progress made before (or outside of) a server round-trip into the
  // account on login.
  //
  // Rewritten for migration 001. The previous version bulk-upserted straight
  // into user_solved_problems, which now breaks in two ways:
  //
  //   * the 30-inserts-per-minute trigger rejects row 31, and because that
  //     aborts the whole statement a guest with more than 30 solves lost the
  //     entire merge -- exactly the people this feature exists for
  //   * an unknown problem_id (a renamed or removed problem still sitting in
  //     someone's localStorage) aborts the statement too
  //
  // merge_guest_progress handles both: it filters ids against public.problems,
  // sets the rate-limit bypass, and is idempotent, so a repeat login reports 0
  // merged instead of failing or double-counting.
  //
  // Both the guest key and the user-scoped key are read. The user-scoped one is
  // normally just a mirror of the server, but if a solve was recorded while
  // offline it is the only copy -- and the RPC makes re-sending known ids free.
  const mergeLocalStorageProgress = async (userId: string): Promise<GuestMergeResult | null> => {
    if (!isSupabaseConfigured) return null;

    const readIds = (prefix: string): string[] => {
      const seen = new Set<string>();
      for (const key of [`${prefix}${userId}`, `${prefix}guest`]) {
        try {
          const raw = localStorage.getItem(key);
          if (!raw) continue;
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) parsed.forEach((v) => typeof v === 'string' && seen.add(v));
        } catch {
          // A corrupted entry shouldn't take the whole merge down with it.
        }
      }
      return [...seen];
    };

    let mergedSolved = 0;
    let skippedSolved = 0;
    let solvedFailed = false;

    try {
      const solvedIds = readIds('pyquests_solved_ids_');
      if (solvedIds.length > 0) {
        const { data, error } = await supabase.rpc('merge_guest_progress', {
          p_problem_ids: solvedIds,
        });
        if (error) {
          console.error('merge_guest_progress failed:', error);
          solvedFailed = true;
        } else {
          // RETURNS TABLE, so supabase-js hands back an array of one row.
          const row = Array.isArray(data) ? data[0] : data;
          mergedSolved = row?.merged_count ?? 0;
          skippedSolved = row?.skipped_count ?? 0;
        }
      }

      // Review rows have no rate limit, but the same problem_id validation
      // applies -- so filter against the bundled problem list before writing
      // rather than letting one stale id abort the statement.
      const reviewIds = readIds('pyquests_review_ids_').filter((id) => KNOWN_PROBLEM_IDS.has(id));
      if (reviewIds.length > 0) {
        const { error } = await supabase.from('user_review_problems').upsert(
          reviewIds.map((pid) => ({ user_id: userId, problem_id: pid })),
          { onConflict: 'user_id,problem_id', ignoreDuplicates: true }
        );
        if (error) console.error('user_review_problems merge failed:', error);
      }

      // Chapters and quiz answers reference chapter ids, which have no FK and
      // no rate limit, so a plain upsert is still correct for them.
      const chapterIds = readIds('pyquests_read_chapters_');
      if (chapterIds.length > 0) {
        const { error } = await supabase.from('user_read_chapters').upsert(
          chapterIds.map((cid) => ({ user_id: userId, chapter_id: cid })),
          { onConflict: 'user_id,chapter_id', ignoreDuplicates: true }
        );
        if (error) console.error('user_read_chapters merge failed:', error);
      }

      const quizRecords: { user_id: string; chapter_id: string; question_index: number; answer_index: number }[] = [];
      for (const key of [`pyquests_docs_quiz_answers_${userId}`, 'pyquests_docs_quiz_answers_guest']) {
        try {
          const raw = localStorage.getItem(key);
          if (!raw) continue;
          for (const [composite, answerIndex] of Object.entries(JSON.parse(raw) as Record<string, number>)) {
            const match = composite.match(/^(.+)_(\d+)$/);
            if (!match) continue;
            quizRecords.push({
              user_id: userId,
              chapter_id: match[1],
              question_index: parseInt(match[2], 10),
              answer_index: answerIndex,
            });
          }
        } catch { /* ignore a corrupted entry */ }
      }
      if (quizRecords.length > 0) {
        const { error } = await supabase.from('user_quiz_answers').upsert(quizRecords, {
          onConflict: 'user_id,chapter_id,question_index',
        });
        if (error) console.error('user_quiz_answers merge failed:', error);
      }

      // Sandbox runs are a counter, not a set, so they add rather than union.
      const guestRuns = parseInt(localStorage.getItem('pyquests_sandbox_runs_guest') || '0', 10);
      if (Number.isFinite(guestRuns) && guestRuns > 0) {
        const { data: profileRow } = await supabase
          .from('profiles')
          .select('sandbox_runs')
          .eq('id', userId)
          .single();
        const { error } = await supabase
          .from('profiles')
          .update({ sandbox_runs: (profileRow?.sandbox_runs ?? 0) + guestRuns })
          .eq('id', userId);
        if (error) console.error('sandbox_runs merge failed:', error);
      }

      // Guest keys are cleared only once the solve merge is known to have
      // landed. If it failed, they stay put and the next login retries.
      //
      // streak and last_solved_date are deliberately NOT merged: migration 001
      // derives them from user_solved_problems, so they recompute themselves
      // from the rows just inserted.
      if (!solvedFailed) {
        for (const key of [
          'pyquests_solved_ids_guest',
          'pyquests_review_ids_guest',
          'pyquests_read_chapters_guest',
          'pyquests_docs_quiz_answers_guest',
          'pyquests_sandbox_runs_guest',
          'pyquests_streak_guest',
          'pyquests_last_solved_date_guest',
        ]) {
          localStorage.removeItem(key);
        }
      }

      return { mergedSolved, skippedSolved, failed: solvedFailed };
    } catch (err) {
      console.error('Merge local storage progress error:', err);
      return { mergedSolved, skippedSolved, failed: true };
    }
  };

  const refreshLeaderboard = async () => {
    try {
      const userMap: Record<string, LeaderboardUser> = {};

      if (isSupabaseConfigured) {
        // Public leaderboard data (nickname + streak + solved_count, no
        // email) comes from a view so it stays readable without exposing
        // profiles.email. solved_count is aggregated server-side in the
        // view (GROUP BY user_id) instead of being computed here by
        // fetching every row of user_solved_problems -- that table has
        // long since passed PostgREST's default 1000-row response cap, so
        // a raw unbounded select was silently returning a different
        // arbitrary slice of rows on every call, making counts flap on
        // every refresh. The view's aggregate always returns exactly one
        // row per profile, so it can never be truncated like that.
        const primaryRes = await supabase
          .from('leaderboard_public')
          .select('id, display_name, streak, solved_count, xp, title_id, name_color, avatar_equipped');

        let profData: any[] | null = primaryRes.data;
        let profErr = primaryRes.error;

        if (profErr) {
          // Graceful fallback before migrations/007_avatar_wardrobe.sql is applied
          const fallbackRes = await supabase
            .from('leaderboard_public')
            .select('id, display_name, streak, solved_count, xp, title_id, name_color');
          profData = fallbackRes.data;
          profErr = fallbackRes.error;
        }

        if (!profErr && profData) {
          profData.forEach((item: any) => {
            userMap[item.id] = {
              id: item.id,
              display_name: item.display_name || '익명 러너',
              email: '',
              streak: item.streak || 0,
              solved_count: item.solved_count || 0,
              xp: item.xp || 0,
              title_id: item.title_id,
              name_color: item.name_color,
              avatar_equipped: item.avatar_equipped ? sanitizePublicEquipped(item.avatar_equipped) : null,
            };
          });
        } else if (profErr) {
          console.warn('Supabase leaderboard fetch notice:', profErr);
        }
      }

      // leaderboard_public already drops rows with profiles.hidden = true,
      // so there is nothing left to filter here -- this used to re-apply a
      // client-side UUID list that devtools could edit away.
      let formatted = Object.values(userMap);

      // Guarantee active logged-in user OR guest runner is ALWAYS displayed on the leaderboard
      const activeUserId = user?.id || localStorage.getItem('pyquests_last_user_id') || 'local_runner';
      const activeUserEmail = user?.email || localStorage.getItem('pyquests_last_user_email') || 'local@pyquests.local';
      // A hidden account must not be re-added by the "always show me" block
      // below, which would otherwise put it back right after the view had
      // filtered it out. Read from the profile rather than a hardcoded list,
      // so hiding an account is a DB update with no deploy.
      const isActiveUserExcluded = profile?.hidden === true;

      const userKey = `pyquests_solved_ids_${activeUserId}`;
      const savedLocal = localStorage.getItem(userKey);
      const localSolvedIds: string[] = savedLocal ? JSON.parse(savedLocal) : [];
      const localSolvedCount = localSolvedIds.length;
      const localXp = totalXp(problems, localSolvedIds);
      const userStreak = profile?.streak || parseInt(localStorage.getItem(`pyquests_streak_${activeUserId}`) || '0', 10);

      if (!isActiveUserExcluded) {
        // This browser's copy is always the newest (syncAvatarWardrobe writes it first).
        const selfEquipped = readStoredWardrobe(user?.id).equipped;
        const existingIndex = formatted.findIndex((u) => u.id === activeUserId || (u.email && activeUserEmail && u.email.toLowerCase() === activeUserEmail.toLowerCase()));
        if (existingIndex !== -1) {
          // Logged-in users already have a DB row here -- trust it as-is.
          // Mixing in the local cache via Math.max let a stale/out-of-sync
          // browser cache push the displayed count above (or pin it below)
          // the real synced total, which is why the same account's rank
          // used to flicker between different numbers on every refresh.
          // Local cache is only meaningful as an optimistic estimate for
          // guests who have no DB row at all (handled below).
          if (!user) {
            formatted[existingIndex].solved_count = Math.max(formatted[existingIndex].solved_count || 0, localSolvedCount);
            formatted[existingIndex].xp = Math.max(formatted[existingIndex].xp || 0, localXp);
            formatted[existingIndex].streak = Math.max(formatted[existingIndex].streak || 0, userStreak);
          }
          formatted[existingIndex].avatar_equipped = selfEquipped;
        } else if (localSolvedCount > 0 || userStreak > 0 || user) {
          formatted.push({
            id: activeUserId,
            display_name: profile?.display_name || (user?.email ? user.email.split('@')[0] : '나 (게스트 러너)'),
            email: activeUserEmail,
            streak: userStreak,
            solved_count: localSolvedCount,
            xp: localXp,
            title_id: profile?.title_id,
            name_color: profile?.name_color,
            avatar_equipped: selfEquipped,
          });
        }
      }

      // Ranked by XP, so harder problems count for more; ties by solved_count, then streak
      formatted.sort((a, b) => ((b.xp ?? 0) - (a.xp ?? 0)) || (b.solved_count - a.solved_count) || (b.streak - a.streak));

      // Show ONLY Top 10 real registered users from database / session
      const combined = formatted;

      // Show TOP 10 users on the leaderboard
      updateLeaderboardState(combined.slice(0, 10));
    } catch (err) {
      console.error('Leaderboard error:', err);
      updateLeaderboardState([]);
    }
  };

  // Runs once when the app loads so the feed isn't empty just because
  // nothing's been solved since THIS tab opened -- without this, a solve
  // from a minute before a new visitor's page load would never show up
  // until someone solves something new. Grabs the most recent few rows
  // (skipping excluded accounts happens inside handleNewSolveActivity) and
  // seeds lastSeenSolvedAtRef so the regular poll below only picks up
  // anything newer than what was just shown.
  const seedRecentActivity = async () => {
    if (!isSupabaseConfigured) return;
    try {
      const { data, error } = await supabase
        .from('recent_activity_public')
        .select('problem_id, solved_at, display_name')
        .order('solved_at', { ascending: false })
        .limit(10);

      if (error || !data || data.length === 0) {
        lastSeenSolvedAtRef.current = new Date().toISOString();
        return;
      }

      lastSeenSolvedAtRef.current = data[0].solved_at;

      // Only the single latest gets shown (Dashboard renders recentActivity[0]
      // only), so just resolve that one instead of feeding all 10 through
      // handleNewSolveActivity in a loop -- that used to fire 10 sequential
      // lookups + state updates on every page load, which was visible as the
      // banner flickering through old names before landing on the real one.
      // Hidden accounts are already filtered out by the view; all that's
      // left to skip is a problem id this build doesn't know the title for.
      const latestValid = data.find((row) => PROBLEM_TITLE_BY_ID.has(row.problem_id));
      if (latestValid) {
        handleNewSolveActivity(latestValid);
      }
    } catch (err) {
      console.error('Activity feed seed error:', err);
      lastSeenSolvedAtRef.current = new Date().toISOString();
    }
  };

  // Polling fallback for the activity feed -- see the comment where this is
  // scheduled for why this exists alongside the (currently non-functional)
  // realtime subscription. Only rows solved since the last poll are turned
  // into feed entries, oldest first, via the same path realtime would use.
  const pollRecentActivity = async () => {
    if (!isSupabaseConfigured) return;
    try {
      const { data, error } = await supabase
        .from('recent_activity_public')
        .select('problem_id, solved_at, display_name')
        .gt('solved_at', lastSeenSolvedAtRef.current)
        .order('solved_at', { ascending: true })
        .limit(20);

      if (error || !data || data.length === 0) return;

      lastSeenSolvedAtRef.current = data[data.length - 1].solved_at;
      for (const row of data) {
        handleNewSolveActivity(row);
      }
    } catch (err) {
      console.error('Activity feed poll error:', err);
    }
  };

  // Turns one public.recent_activity_public row into a "OOO님이 방금 '문제'를
  // 풀었어요!" feed entry. The view joins display_name on and drops hidden
  // accounts, so this no longer needs a per-row leaderboard lookup (it used
  // to fire one extra request per feed entry) and never sees a user_id.
  const handleNewSolveActivity = (row: RecentActivityRow) => {
    if (!row?.problem_id || !row.display_name) return;

    const problemTitle = PROBLEM_TITLE_BY_ID.get(row.problem_id);
    if (!problemTitle) return;

    const entry: ActivityEvent = {
      id: `${row.display_name}_${row.problem_id}_${row.solved_at}`,
      displayName: row.display_name,
      problemTitle,
      insertedAt: Date.now(),
    };

    setRecentActivity((prev) => [entry, ...prev].slice(0, MAX_RECENT_ACTIVITY));
  };

  const fetchUserSolvedIds = async (): Promise<string[]> => {
    if (!isSupabaseConfigured || !user) return [];
    try {
      const { data, error } = await supabase
        .from('user_solved_problems')
        .select('problem_id')
        .eq('user_id', user.id);

      if (!error && data) {
        return data.map((row) => row.problem_id);
      }
    } catch (err) {
      console.error('Fetch solved ids error:', err);
    }
    return [];
  };

  const fetchUserReadChapterIds = async (): Promise<string[]> => {
    if (!isSupabaseConfigured || !user) return [];
    try {
      const { data, error } = await supabase
        .from('user_read_chapters')
        .select('chapter_id')
        .eq('user_id', user.id);

      if (!error && data) {
        return data.map((row) => row.chapter_id);
      }
    } catch (err) {
      console.error('Fetch read chapter ids error:', err);
    }
    return [];
  };

  const fetchUserReviewProblemIds = async (): Promise<string[]> => {
    if (!isSupabaseConfigured || !user) return [];
    try {
      const { data, error } = await supabase
        .from('user_review_problems')
        .select('problem_id')
        .eq('user_id', user.id);

      if (!error && data) {
        return data.map((row) => row.problem_id);
      }
    } catch (err) {
      console.error('Fetch review problem ids error:', err);
    }
    return [];
  };

  const fetchUserQuizAnswers = async (): Promise<Record<string, number>> => {
    if (!isSupabaseConfigured || !user) return {};
    try {
      const { data, error } = await supabase
        .from('user_quiz_answers')
        .select('chapter_id, question_index, answer_index')
        .eq('user_id', user.id);

      if (!error && data) {
        const result: Record<string, number> = {};
        data.forEach((row) => {
          result[`${row.chapter_id}_${row.question_index}`] = row.answer_index;
        });
        return result;
      }
    } catch (err) {
      console.error('Fetch quiz answers error:', err);
    }
    return {};
  };

  const signUp = async (email: string, password: string, displayName: string, sharedComputer = false) => {
    if (!isSupabaseConfigured) {
      return { error: { message: '클라우드 데이터베이스 접속 정보가 설정되지 않았습니다.' } };
    }
    const cleanName = (displayName || email.split('@')[0]).trim();
    if (cleanName.length > 5) {
      return { error: { message: '닉네임은 최대 5자까지만 가능합니다.' } };
    }
    if (isProfaneOrForbidden(cleanName)) {
      return { error: { message: '부적절하거나 비하/욕설 단어는 닉네임으로 사용할 수 없습니다.' } };
    }

    try {
      // Check duplication via the public view (profiles itself is locked to
      // the owning row now, so a direct table query would only ever see
      // this session's own row).
      const { data: dupData } = await supabase
        .from('leaderboard_public')
        .select('id')
        .ilike('display_name', cleanName);

      if (dupData && dupData.length > 0) {
        return { error: { message: '이미 사용 중인 닉네임입니다.' } };
      }
    } catch (err) {
      console.warn('Signup duplication check notice:', err);
    }

    // Before the auth call, never after: the storage adapter decides where
    // the token lands at the moment supabase-js writes it.
    setSharedComputerMode(sharedComputer);

    const res = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: cleanName,
          // Sign-up only happens after the consent checkboxes (AuthModal).
          terms_version: LEGAL_VERSION,
          terms_agreed_at: new Date().toISOString(),
        },
      },
    });

    if (res.error) return { error: res.error };
    // An address that's already registered comes back as a user with no
    // identities (Supabase hides which addresses exist) -- and no email is sent.
    if (res.data.user && res.data.user.identities?.length === 0) {
      return { error: { message: 'User already registered' } };
    }
    // With "Confirm email" on there is no session yet: the on_auth_user_created
    // trigger has made the profile, and the student has to click the link.
    if (!res.data.session) return { error: null, needsConfirm: true };
    if (res.data.user) {
      // Create profile row
      await supabase.from('profiles').upsert({
        id: res.data.user.id,
        email,
        display_name: cleanName,
        sandbox_runs: 0,
      });
      refreshLeaderboard();
    }
    return { error: null };
  };

  const signIn = async (email: string, password: string, sharedComputer = false) => {
    if (!isSupabaseConfigured) {
      return { error: { message: '클라우드 데이터베이스 접속 정보가 설정되지 않았습니다.' } };
    }
    setSharedComputerMode(sharedComputer);
    const res = await supabase.auth.signInWithPassword({ email, password });
    if (!res.error) {
      refreshLeaderboard();
    }
    return { error: res.error };
  };

  const signInWithGoogle = async (sharedComputer = false, consented = false) => {
    if (!isSupabaseConfigured) {
      return { error: { message: '클라우드 데이터베이스 접속 정보가 설정되지 않았습니다.' } };
    }
    // Agreed on the sign-up form: OAuth can't carry it, so it waits in this
    // tab's sessionStorage and is written to the account on return.
    if (consented) {
      try {
        sessionStorage.setItem(CONSENT_KEY, LEGAL_VERSION);
      } catch {
        // storage blocked: ConsentGate asks again after the redirect
      }
    }
    // Survives the round trip to Google: sessionStorage is per-tab, and the
    // OAuth redirect comes back into the same tab, so the flag is still set
    // when detectSessionInUrl writes the token.
    setSharedComputerMode(sharedComputer);
    const res = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
    return { error: res.error };
  };

  // `reason` only affects what the user is told. Everything else about an
  // idle logout is identical to pressing the button.
  const signOut = async (reason: 'user' | 'idle' = 'user') => {
    const leavingUserId = user?.id ?? localStorage.getItem('pyquests_last_user_id');
    // Read before clearSharedComputerMode() below wipes the flag.
    const sharedSession = isSharedComputerMode();

    if (isSupabaseConfigured) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        // A failed round trip must not leave the browser logged in --
        // purgeSignedOutAccountLocalStorage below drops the token either way.
        console.warn('Sign-out request failed, clearing locally anyway:', err);
      }
    }

    purgeSignedOutAccountLocalStorage(leavingUserId, sharedSession);
    clearSharedComputerMode();
    clearIdleTimer();

    mergedForUserRef.current = null;
    setGuestMergeResult(null);
    setUser(null);
    setSession(null);
    setProfile(null);
    setIdleLoggedOut(reason === 'idle');
  };

  // Only creates the profile row if it's genuinely missing (needed for the
  // FK on tables like user_solved_problems) -- ignoreDuplicates makes this
  // INSERT ... ON CONFLICT DO NOTHING instead of DO UPDATE, so it never
  // touches an existing row. This used to overwrite display_name back to
  // the email prefix on every solve/review/quiz sync, silently wiping out
  // any nickname the user had actually set.
  const ensureProfileExists = async (userId: string, userEmail: string) => {
    if (!isSupabaseConfigured) return;
    try {
      await supabase.from('profiles').upsert({
        id: userId,
        email: userEmail,
        display_name: userEmail.split('@')[0],
      }, { onConflict: 'id', ignoreDuplicates: true });
    } catch (err) {
      console.error('Ensure profile error:', err);
    }
  };

  // Failures the browser sees are also reported to public.client_errors
  // (migration 006) so the admin dashboard shows them -- once a minute per
  // kind at most.
  const reportedAtRef = useRef<Record<string, number>>({});
  const reportClientError = (kind: string, detail: string) => {
    if (!isSupabaseConfigured || !user) return;
    const now = Date.now();
    if (now - (reportedAtRef.current[kind] ?? 0) < 60_000) return;
    reportedAtRef.current[kind] = now;
    supabase.rpc('log_client_error', { p_kind: kind, p_detail: detail.slice(0, 500) }).then(() => undefined, () => undefined);
  };

  // ignoreDuplicates = INSERT … ON CONFLICT DO NOTHING. The plain upsert is
  // ON CONFLICT DO UPDATE, which needs UPDATE on the table -- and
  // authenticated has only SELECT and INSERT here (migration 001), so every
  // live save was refused and a solve only reached the server if the next
  // page load's guest merge happened to push it.
  const insertSolve = async (userId: string, problemId: string): Promise<string | null> => {
    try {
      const { error } = await supabase.from('user_solved_problems').upsert(
        { user_id: userId, problem_id: problemId },
        { onConflict: 'user_id,problem_id', ignoreDuplicates: true }
      );
      return error ? `${error.code ?? ''} ${error.message}`.trim() : null;
    } catch (err) {
      return err instanceof Error ? err.message : String(err);
    }
  };

  const [pendingSaveCount, setPendingSaveCount] = useState(0);
  const retryingRef = useRef(false);

  const retryPendingSaves = async () => {
    if (!isSupabaseConfigured || !user || retryingRef.current) return;
    const ids = readPending(user.id);
    if (!ids.length) return;
    retryingRef.current = true;
    try {
      const saved: string[] = [];
      for (const id of ids) {
        const failure = await insertSolve(user.id, id);
        if (failure) {
          reportClientError('solve_save_retry', failure);
          break; // still failing; the next retry tries the rest
        }
        saved.push(id);
      }
      if (saved.length) {
        removePending(user.id, saved);
        window.dispatchEvent(new Event(SOLVED_SAVED_EVENT));
        await refreshProfileStats();
        refreshLeaderboard();
      }
    } finally {
      retryingRef.current = false;
    }
  };

  const syncSolvedToSupabase = async (problemId: string) => {
    if (!isSupabaseConfigured || !user) return;
    try {
      await ensureProfileExists(user.id, user.email || '');
      const failure = await insertSolve(user.id, problemId);
      if (failure) {
        console.error('user_solved_problems insert failed:', failure);
        addPending(user.id, problemId);
        reportClientError('solve_save', failure);
        return;
      }
      removePending(user.id, [problemId]);
      window.dispatchEvent(new Event(SOLVED_SAVED_EVENT));

      const { error: updateError } = await supabase.from('profiles').update({
        updated_at: new Date().toISOString(),
      }).eq('id', user.id);
      if (updateError) {
        console.error('profiles updated_at touch failed:', updateError);
      }

      // streak / solved_count / last_solved_date are recomputed by the
      // refresh_solver_stats trigger on the insert above, so re-read the row
      // to show the authoritative values instead of the optimistic ones the
      // UI computed locally.
      await refreshProfileStats();
      refreshLeaderboard();
    } catch (err) {
      console.error('Sync solved error:', err);
      addPending(user.id, problemId);
      reportClientError('solve_save', err instanceof Error ? err.message : String(err));
    }
  };

  // Keep the count in step with storage, and retry: right after login, every
  // 30 s while something is waiting, and when the connection comes back.
  const userIdForPending = user?.id;
  useEffect(() => {
    if (!userIdForPending) {
      setPendingSaveCount(0);
      return;
    }
    const sync = () => setPendingSaveCount(readPending(userIdForPending).length);
    sync();
    window.addEventListener(PENDING_SAVES_EVENT, sync);
    return () => window.removeEventListener(PENDING_SAVES_EVENT, sync);
  }, [userIdForPending]);

  const retryRef = useRef(retryPendingSaves);
  retryRef.current = retryPendingSaves;
  useEffect(() => {
    if (!userIdForPending || pendingSaveCount === 0) return;
    void retryRef.current();
    const id = window.setInterval(() => void retryRef.current(), 30_000);
    const online = () => void retryRef.current();
    window.addEventListener('online', online);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('online', online);
    };
  }, [userIdForPending, pendingSaveCount]);

  // Insert-or-ignore: only the first miss / view per problem is kept, and the
  // tables refuse UPDATE, so the time can't be moved after the fact.
  const logFirstEvent = (table: 'user_quiz_misses' | 'user_answer_views', problemId: string) => {
    if (!isSupabaseConfigured || !user) return;
    supabase
      .from(table)
      .upsert({ user_id: user.id, problem_id: problemId }, { onConflict: 'user_id,problem_id', ignoreDuplicates: true })
      .then(({ error }) => {
        if (error) {
          console.error(`${table} insert failed:`, error);
          reportClientError(`${table}_save`, `${error.code ?? ''} ${error.message}`);
        }
      });
  };
  const logQuizMiss = (problemId: string) => logFirstEvent('user_quiz_misses', problemId);
  const logAnswerView = (problemId: string) => logFirstEvent('user_answer_views', problemId);

  const syncReadChapterToSupabase = async (chapterId: string, isRead: boolean) => {
    if (!isSupabaseConfigured || !user) return;
    try {
      if (isRead) {
        await ensureProfileExists(user.id, user.email || '');
        const { error } = await supabase.from('user_read_chapters').upsert(
          { user_id: user.id, chapter_id: chapterId },
          { onConflict: 'user_id,chapter_id', ignoreDuplicates: true }
        );
        if (error) reportClientError('chapter_save', `${error.code ?? ''} ${error.message}`);
      } else {
        const { error } = await supabase.from('user_read_chapters')
          .delete()
          .eq('user_id', user.id)
          .eq('chapter_id', chapterId);
        if (error) reportClientError('chapter_save', `${error.code ?? ''} ${error.message}`);
      }
    } catch (err) {
      console.error('Sync read chapter error:', err);
    }
  };

  const syncReviewProblemToSupabase = async (problemId: string, isInReview: boolean) => {
    if (!isSupabaseConfigured || !user) return;
    try {
      if (isInReview) {
        await ensureProfileExists(user.id, user.email || '');
        const { error } = await supabase.from('user_review_problems').upsert(
          { user_id: user.id, problem_id: problemId },
          { onConflict: 'user_id,problem_id', ignoreDuplicates: true }
        );
        if (error) reportClientError('review_save', `${error.code ?? ''} ${error.message}`);
      } else {
        const { error } = await supabase.from('user_review_problems')
          .delete()
          .eq('user_id', user.id)
          .eq('problem_id', problemId);
        if (error) reportClientError('review_save', `${error.code ?? ''} ${error.message}`);
      }
    } catch (err) {
      console.error('Sync review problem error:', err);
    }
  };

  const syncQuizAnswerToSupabase = async (chapterId: string, questionIndex: number, answerIndex: number) => {
    if (!isSupabaseConfigured || !user) return;
    try {
      await ensureProfileExists(user.id, user.email || '');
      const { error } = await supabase.from('user_quiz_answers').upsert(
        { user_id: user.id, chapter_id: chapterId, question_index: questionIndex, answer_index: answerIndex },
        { onConflict: 'user_id,chapter_id,question_index' }
      );
      if (error) reportClientError('quiz_save', `${error.code ?? ''} ${error.message}`);
    } catch (err) {
      console.error('Sync quiz answer error:', err);
    }
  };

  // Re-reads the server-derived stat columns after a solve. They are owned
  // by the refresh_solver_stats trigger, not by this client.
  const refreshProfileStats = async () => {
    if (!isSupabaseConfigured || !user) return;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('streak, last_solved_date, sandbox_runs')
        .eq('id', user.id)
        .single();

      if (error || !data) return;
      setProfile((prev) => (prev ? { ...prev, ...data } : prev));
    } catch (err) {
      console.error('Refresh profile stats error:', err);
    }
  };

  // Sandbox run count is the only stat this client still owns -- it has no
  // server-side source to derive from. streak / last_solved_date /
  // solved_count used to be written here from client-side arithmetic, which
  // meant anyone could set them to whatever they liked; migration 001 derives
  // them from user_solved_problems and ignores client writes.
  const syncSandboxRunsToSupabase = async (sandboxRuns: number) => {
    if (!isSupabaseConfigured || !user) return;
    try {
      const { error } = await supabase.from('profiles').upsert({
        id: user.id,
        email: user.email || '',
        display_name: profile?.display_name || user.email?.split('@')[0] || '러너',
        sandbox_runs: sandboxRuns,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });

      if (error) {
        console.error('profiles sandbox_runs sync failed:', error);
        return;
      }

      setProfile((prev) => prev ? { ...prev, sandbox_runs: sandboxRuns } : null);
    } catch (err) {
      console.error('Sync sandbox runs error:', err);
    }
  };

  const updateCosmetics = async (changes: { title_id?: string | null; name_color?: string | null }) => {
    if (!user || !isSupabaseConfigured) {
      return { error: '로그인한 회원만 칭호와 이름 색을 고를 수 있어요.' };
    }
    const { error } = await supabase.from('profiles').update(changes).eq('id', user.id);
    if (error) {
      console.error('Cosmetics update failed:', error);
      // The trigger's pyquests_locked_cosmetic: XP on this screen was ahead of the server's.
      return {
        error: error.message?.includes('pyquests_locked_cosmetic')
          ? '아직 열리지 않았어요. XP가 서버에 반영되면 다시 시도해 주세요.'
          : '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      };
    }
    setProfile((prev) => (prev ? { ...prev, ...changes } : prev));
    refreshLeaderboard();
    return {};
  };

  // Terms consent. Every account needs the current LEGAL_VERSION in its auth
  // metadata: set at email sign-up, written after the redirect for a Google
  // sign-up from the sign-up tab, and otherwise asked for by ConsentGate --
  // which is what catches a first Google sign-in from the login tab, where
  // Supabase creates the account before anything could be asked.
  const [consentWriting, setConsentWriting] = useState(false);
  const needsConsent =
    isSupabaseConfigured && !!user && !consentWriting && user.user_metadata?.terms_version !== LEGAL_VERSION;

  const writeConsent = async () => {
    setConsentWriting(true);
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: { terms_version: LEGAL_VERSION, terms_agreed_at: new Date().toISOString() },
      });
      if (!error && data.user) setUser(data.user);
      return error ? { error: authErrorKo(error.message) } : {};
    } finally {
      setConsentWriting(false);
    }
  };

  // Consent given on the sign-up tab before a Google redirect.
  const recordPendingConsent = async (signedIn: User) => {
    let pending: string | null = null;
    try {
      pending = sessionStorage.getItem(CONSENT_KEY);
      if (pending) sessionStorage.removeItem(CONSENT_KEY);
    } catch {
      return;
    }
    if (pending !== LEGAL_VERSION || signedIn.user_metadata?.terms_version === LEGAL_VERSION) return;
    await writeConsent();
  };

  const acceptTerms = () => writeConsent();

  // Outfit changes are written locally at once and sent to the server through
  // one queue: debounced, one request in flight, always the latest local copy.
  // So rapid clicks can't land out of order, and an offline change goes up on
  // the next load or when the connection comes back. (They used to also go to
  // auth user_metadata on every click, which bloated the JWT and made each
  // USER_UPDATED event re-read a not-yet-updated profile.)
  const wardrobeUserIdRef = useRef<string | null>(null);
  wardrobeUserIdRef.current = user?.id ?? null;
  const wardrobePushRef = useRef<{ timer: ReturnType<typeof setTimeout> | null; running: boolean; again: boolean }>({
    timer: null,
    running: false,
    again: false,
  });

  const pushWardrobeNow = async () => {
    const q = wardrobePushRef.current;
    if (q.running) {
      q.again = true;
      return;
    }
    q.running = true;
    try {
      do {
        q.again = false;
        const uid = wardrobeUserIdRef.current;
        if (!uid || !isSupabaseConfigured) break;
        const latest = readStoredWardrobe(uid);
        const { error } = await supabase
          .from('profiles')
          .update({ avatar_equipped: latest.equipped, avatar_wardrobe: latest })
          .eq('id', uid);
        if (error) {
          // Kept locally either way. A purchase the server's XP doesn't cover
          // yet (unsaved solves) is retried on the next load.
          reportClientError('wardrobe_save', `${error.code ?? ''} ${error.message}`);
          break;
        }
        if (!q.again) void refreshLeaderboard();
      } while (q.again);
    } catch {
      // Offline: retried when the connection comes back (see the effect below).
    } finally {
      q.running = false;
    }
  };

  const scheduleWardrobePush = (delayMs = 800) => {
    const q = wardrobePushRef.current;
    if (q.timer) clearTimeout(q.timer);
    q.timer = setTimeout(() => {
      q.timer = null;
      void pushWardrobeNow();
    }, delayMs);
  };

  useEffect(() => {
    if (!user) return;
    const onOnline = () => scheduleWardrobePush(0);
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const syncAvatarWardrobe = async (nextWardrobe: StoredWardrobe) => {
    const stamped: StoredWardrobe = {
      ...nextWardrobe,
      updatedAt: Date.now(),
    };
    writeStoredWardrobe(user?.id, stamped);

    // Own profile & leaderboard row reflect it immediately.
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            avatar_equipped: stamped.equipped,
            avatar_wardrobe: stamped,
          }
        : prev,
    );
    const activeId = user?.id || localStorage.getItem('pyquests_last_user_id') || 'local_runner';
    setLeaderboard((prev) =>
      prev.map((row) =>
        row.id === activeId ? { ...row, avatar_equipped: stamped.equipped } : row,
      ),
    );

    if (user && isSupabaseConfigured) scheduleWardrobePush();
  };

  const updateDisplayName = async (newDisplayName: string) => {
    if (!user) {
      setAuthModalOpen(true);
      return { error: { message: '로그인한 회원만 닉네임을 변경할 수 있습니다. 먼저 로그인해 주세요.' } };
    }

    const cleanName = newDisplayName.trim();
    if (!cleanName) {
      return { error: { message: '닉네임을 입력해 주세요.' } };
    }
    if (cleanName.length > 5) {
      return { error: { message: '닉네임은 최대 5자까지만 가능합니다.' } };
    }
    if (isProfaneOrForbidden(cleanName)) {
      return { error: { message: '부적절하거나 비하/욕설 단어는 닉네임으로 사용할 수 없습니다.' } };
    }

    const activeUserId = user.id;

    // 1. Duplication check in Supabase profiles table
    if (isSupabaseConfigured) {
      try {
        const { data: existing, error: dupErr } = await supabase
          .from('leaderboard_public')
          .select('id, display_name')
          .ilike('display_name', cleanName);

        if (!dupErr && existing) {
          const otherUserMatch = existing.find((p) => p.id !== activeUserId);
          if (otherUserMatch) {
            return { error: { message: '이미 다른 러너가 사용 중인 닉네임입니다.' } };
          }
        }
      } catch (err) {
        console.warn('Duplication check warning:', err);
      }
    }

    // 2. Duplication check in current cached leaderboard
    const isDuplicateInLeaderboard = leaderboard.some(
      (u) => u.id !== activeUserId && u.display_name.toLowerCase() === cleanName.toLowerCase()
    );
    if (isDuplicateInLeaderboard) {
      return { error: { message: '이미 사용 중인 닉네임입니다.' } };
    }

    // Save to local storage for instant availability. The unscoped
    // `pyquests_display_name` twin that used to be written here had no
    // reader anywhere in the app -- it only left the last person's nickname
    // sitting in a shared browser.
    localStorage.setItem(`pyquests_display_name_${activeUserId}`, cleanName);

    // Update profile state
    setProfile((prev) => {
      if (prev) {
        return { ...prev, display_name: cleanName };
      }
      return {
        id: activeUserId,
        email: user?.email || '',
        display_name: cleanName,
        streak: 0,
        last_solved_date: null,
        sandbox_runs: 0,
      };
    });

    if (isSupabaseConfigured && user) {
      try {
        const { error } = await supabase
          .from('profiles')
          .upsert({
            id: user.id,
            email: user.email || '',
            display_name: cleanName,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'id' });

        if (error) {
          console.error('Supabase profile name update error:', error);
          return { error };
        }
      } catch (err) {
        console.error('Update display name error:', err);
        return { error: err };
      }
    }

    // Refresh leaderboard with new display name
    await refreshLeaderboard();
    return {};
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        isConfigured: isSupabaseConfigured,
        authModalOpen,
        setAuthModalOpen,
        authModalMode,
        openAuthModal,
        leaderboard,
        refreshLeaderboard,
        recentActivity,
        signUp,
        signIn,
        signInWithGoogle,
        signOut,
        idleLoggedOut,
        clearIdleLoggedOut: () => setIdleLoggedOut(false),
        idleLimitMinutes: Math.round(IDLE_LIMIT_MS / 60000),
        syncSolvedToSupabase,
        syncSandboxRunsToSupabase,
        guestMergeResult,
        clearGuestMergeResult: () => setGuestMergeResult(null),
        fetchUserSolvedIds,
        syncReadChapterToSupabase,
        fetchUserReadChapterIds,
        syncReviewProblemToSupabase,
        fetchUserReviewProblemIds,
        syncQuizAnswerToSupabase,
        fetchUserQuizAnswers,
        updateDisplayName,
        updateCosmetics,
        syncAvatarWardrobe,
        needsConsent,
        acceptTerms,
        logQuizMiss,
        logAnswerView,
        pendingSaveCount,
        retryPendingSaves,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
