import { useState, useEffect, useRef } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Home, Gift, Trophy, TrendingUp, BookOpen, ChevronRight, Edit3, Shuffle, Lightbulb, Megaphone, Users, Activity, ExternalLink, Copy, Check, LogIn, UserPlus, Smartphone, X } from 'lucide-react';
import type { Problem } from '../data/problems';
import { useAuth } from '../contexts/AuthContext';
import type { LeaderboardUser } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import ProfileEditModal from './ProfileEditModal';
import LearningRoadmap from './LearningRoadmap';
import WinterChallengeCard from './WinterChallengeCard';
import ContestBoard from './ContestBoard';
import ChristmasTree from './ChristmasTree';
import LevelCard from './LevelCard';
import CodePet from './CodePet';
import { AvatarInspectModal, MiniAvatarBadge, useSelfEquipped } from './AvatarShowcase';
import AdminMemberList from './AdminMemberList';
import type { AvatarInspectTarget } from './AvatarShowcase';
import { sanitizePublicEquipped } from '../utils/petWardrobe';
import { levelFor, nextTier, tierFor, totalXp } from '../utils/levels';
import { nameStyle, titleById } from '../utils/cosmetics';
import { triviaItems } from '../data/trivia';
import { changelogEntries } from '../data/changelog';
import { isRunningAsApp, openInstallGuide } from '../utils/installApp';
import { challengeYear } from '../utils/winterEvent';
import { treeYear } from '../utils/christmasTree';

type RankingMode = 'all' | 'week' | 'python' | 'pylib' | 'sql' | 'java' | 'js' | 'c' | 'html' | 'css' | 'algorithm' | 'rust';

const RANKING_TABS: { id: RankingMode; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'week', label: '이번 주' },
  { id: 'python', label: 'Python' },
  { id: 'pylib', label: 'Python Lib' },
  { id: 'sql', label: 'SQL' },
  { id: 'java', label: 'Java' },
  { id: 'c', label: 'C' },
  { id: 'html', label: 'HTML' },
  { id: 'css', label: 'CSS' },
  { id: 'js', label: 'JS' },
  { id: 'algorithm', label: '알고리즘' },
  { id: 'rust', label: 'Rust' },
];

// Solved-problem counts for the "이번 주"/per-language tabs, read from
// server-side aggregate views (migration 001).
//
// This used to page through every row of user_solved_problems with .range()
// and count client-side, because `language` only existed in the bundled
// problems.ts and there was nothing to join against in the database. Two
// problems with that: it needed a public SELECT policy on the raw table (so
// anyone could enumerate who solved what and when), and an anonymous visitor
// downloaded the entire table on every tab switch. public.problems now
// mirrors problems.ts including `language`, so the grouping happens in the
// view and each tab is a single bounded request.
//
// Hidden accounts (admin/test/manipulation) are filtered inside the views, so
// EXCLUDED_LEADERBOARD_IDS is no longer consulted here -- a client-side list
// could always be edited away in devtools anyway.
async function fetchFilteredLeaderboard(mode: RankingMode): Promise<LeaderboardUser[]> {
  if (mode === 'all') return [];

  const runQuery = (withAvatar: boolean) => {
    const cols = withAvatar
      ? 'id, display_name, streak, solved_count, xp, total_xp, title_id, name_color, avatar_equipped'
      : 'id, display_name, streak, solved_count, xp, total_xp, title_id, name_color';
    const base =
      mode === 'week'
        ? supabase.from('weekly_leaderboard_public').select(cols)
        : supabase.from('language_leaderboard_public').select(cols).eq('language', mode);
    return base
      .order('xp', { ascending: false })
      .order('solved_count', { ascending: false })
      .order('streak', { ascending: false })
      .limit(10);
  };

  let res = await runQuery(true);
  if (res.error) {
    res = await runQuery(false);
  }
  const { data, error } = res;

  if (error || !data) return [];

  return data.map((row: any) => ({
    id: row.id,
    display_name: row.display_name || '러너_' + String(row.id).slice(0, 5),
    email: '',
    streak: row.streak || 0,
    solved_count: row.solved_count || 0,
    xp: row.xp || 0,
    tier_xp: row.total_xp || 0,
    title_id: row.title_id,
    name_color: row.name_color,
    avatar_equipped: row.avatar_equipped ? sanitizePublicEquipped(row.avatar_equipped) : null,
  }));
}

// Member-count and solved-count-distribution stats for the admin-only
// dashboard section. leaderboard_public returns exactly one row per profile
// (see the view's own comment in supabase_schema.sql), so a plain unfiltered
// select is a safe, unbounded-free total -- no pagination needed at this scale.
interface AdminStats {
  total: number;
  active: number;
  avgSolved: number;
  buckets: { label: string; count: number }[];
}

async function fetchAdminStats(): Promise<AdminStats | null> {
  const { data, error } = await supabase.from('leaderboard_public').select('id, solved_count');
  if (error || !data) return null;

  const counts = data.map((u: any) => u.solved_count || 0);
  const total = counts.length;
  const active = counts.filter((n) => n > 0).length;
  const avgSolved = total > 0 ? counts.reduce((sum, n) => sum + n, 0) / total : 0;

  const bucketDefs: { label: string; test: (n: number) => boolean }[] = [
    { label: '0개', test: (n) => n === 0 },
    { label: '1~5개', test: (n) => n >= 1 && n <= 5 },
    { label: '6~10개', test: (n) => n >= 6 && n <= 10 },
    { label: '11~20개', test: (n) => n >= 11 && n <= 20 },
    { label: '21개+', test: (n) => n >= 21 },
  ];
  const buckets = bucketDefs.map((b) => ({ label: b.label, count: counts.filter(b.test).length }));

  return { total, active, avgSolved, buckets };
}

// Saves the browsers reported as failed (migration 006), last 7 days.
interface ClientErrorRow {
  kind: string;
  count: number;
  users: number;
  last_at: string;
  detail: string | null;
}

const ERROR_KIND_LABELS: Record<string, string> = {
  solve_save: '풀이 저장',
  solve_save_retry: '풀이 재시도',
  chapter_save: '가이드 읽음 저장',
  review_save: '오답노트 저장',
  quiz_save: '가이드 퀴즈 저장',
  wardrobe_save: '코디 저장',
};

async function fetchClientErrors(): Promise<ClientErrorRow[] | null> {
  const { data, error } = await supabase.rpc('admin_client_error_summary', { p_days: 7 });
  return error ? null : ((data as ClientErrorRow[]) ?? []);
}

interface DashboardProps {
  problems: Problem[];
  solvedIds: string[];
  streak: number;
  onNavigateToProblems: (language?: string, difficulty?: string) => void;
  onSelectProblem: (problem: Problem) => void;
  sandboxRunCount: number;
  onUnlockAll?: () => void;
  onNavigateToChangelog?: () => void;
  onNavigateToBoard?: () => void;
  onNavigateToContest?: () => void;
}

// The public intro page. A separate Vercel project, so this is a plain
// cross-origin link rather than a route -- see docs/landing-site.md. When a
// custom domain arrives this is the one place in the app that needs changing.
const LANDING_SITE_URL = 'https://pyquests-site.vercel.app';

// Somewhere to point people at when explaining what this site is. The copy
// button exists because that is the actual use -- pasting the address into a
// chat or a class handout -- and selecting it out of the address bar of a new
// tab is more work than it sounds.
// The dashboard used to be one five-screen scroll of fourteen cards. It is
// split four ways now: 홈 for what to do next, 이벤트 for the pet and the
// seasonal things (12월 챌린지, 모두의 트리), 내 성장 for progress and
// rewards, 랭킹 on its own. The last tab is remembered per browser.
type DashboardTab = 'home' | 'event' | 'growth' | 'ranking';
const DASHBOARD_TAB_KEY = 'pyquests_dashboard_tab';
const DASHBOARD_TABS: { id: DashboardTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: '홈', icon: Home },
  { id: 'event', label: '이벤트', icon: Gift },
  { id: 'growth', label: '내 성장', icon: TrendingUp },
  { id: 'ranking', label: '랭킹', icon: Trophy },
];

function readDashboardTab(): DashboardTab {
  try {
    const saved = localStorage.getItem(DASHBOARD_TAB_KEY);
    if (DASHBOARD_TABS.some((t) => t.id === saved)) return saved as DashboardTab;
  } catch {
    // Storage blocked: start on 홈.
  }
  return 'home';
}

// Phones have no sidebar, so the account controls sit at the right end of
// the tab row there (hidden on desktop, where the sidebar has them).
function MobileAccountButtons() {
  const { user, profile, openAuthModal } = useAuth();
  const selfEquipped = useSelfEquipped();
  if (user) {
    return (
      <span className="mobile-only dash-account-name" title="로그인됨" style={{ gap: '0.4rem' }}>
        <MiniAvatarBadge equipped={selfEquipped} size={22} />
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {profile?.display_name || user.email?.split('@')[0]}
        </span>
      </span>
    );
  }
  return (
    <div className="mobile-only dash-account-buttons">
      <button type="button" className="dash-auth-btn" onClick={() => openAuthModal('login')}>
        <LogIn size={13} />
        로그인
      </button>
      <button type="button" className="dash-auth-btn dash-auth-btn-primary" onClick={() => openAuthModal('signup')}>
        <UserPlus size={13} />
        회원가입
      </button>
    </div>
  );
}

const INSTALL_BANNER_KEY = 'pyquests_install_banner_closed';

// One-line nudge on 홈 for people still using the site in a browser tab.
function InstallAppBanner() {
  const [hidden, setHidden] = useState<boolean>(() => {
    if (isRunningAsApp()) return true;
    try {
      return localStorage.getItem(INSTALL_BANNER_KEY) === '1';
    } catch {
      return false;
    }
  });
  if (hidden) return null;
  const close = () => {
    setHidden(true);
    try {
      localStorage.setItem(INSTALL_BANNER_KEY, '1');
    } catch {
      // Storage blocked: it just comes back next visit.
    }
  };
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.6rem',
        padding: '0.65rem 0.85rem',
        border: '1px solid var(--border-subtle)',
        background: '#ffffff',
      }}
    >
      <Smartphone size={16} style={{ color: '#0969da', flexShrink: 0 }} />
      <span style={{ fontSize: '0.8rem', color: '#1a1a1a', flex: 1, minWidth: 0, lineHeight: 1.5 }}>
        <b>앱으로 설치</b>하면 홈 화면에서 바로 열 수 있어요.
      </span>
      <button
        type="button"
        onClick={openInstallGuide}
        style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0969da', background: 'transparent', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap', padding: '0.2rem' }}
      >
        설치 방법 보기 →
      </button>
      <button
        type="button"
        onClick={close}
        aria-label="설치 안내 닫기"
        style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', padding: '0.2rem' }}
      >
        <X size={15} />
      </button>
    </div>
  );
}

/** A seasonal event (12월 챌린지 or 모두의 트리) is showing on 이벤트 right now. */
function seasonalEventOn(now: Date = new Date()): boolean {
  return challengeYear(now) !== null || treeYear(now) !== null;
}

// More tabs than fit (a phone, or the list growing) scroll sideways instead
// of pushing the account buttons off: the cut-off edge fades, the active tab
// is kept in view, and arrow keys move between tabs.
function DashboardTabBar({ tab, onChange }: { tab: DashboardTab; onChange: (tab: DashboardTab) => void }) {
  const eventOn = seasonalEventOn();
  const listRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const measure = () => setEdges({
      left: el.scrollLeft > 1,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
    });
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', measure);
      ro.disconnect();
    };
  }, []);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [tab]);
  const onKeyDown = (e: ReactKeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = DASHBOARD_TABS.findIndex((t) => t.id === tab);
    const next = DASHBOARD_TABS[(i + step + DASHBOARD_TABS.length) % DASHBOARD_TABS.length].id;
    onChange(next);
    listRef.current?.querySelector<HTMLElement>(`[data-tab="${next}"]`)?.focus();
  };
  return (
    <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid var(--border-subtle)', gap: '0.5rem' }}>
    <div
      ref={listRef}
      role="tablist"
      aria-label="대시보드"
      onKeyDown={onKeyDown}
      className={`dash-tablist${edges.left ? ' fade-left' : ''}${edges.right ? ' fade-right' : ''}`}
    >
      {DASHBOARD_TABS.map(({ id, label, icon: Icon }) => {
        const active = id === tab;
        return (
          <button
            key={id}
            role="tab"
            data-tab={id}
            className="dash-tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.75rem 1.1rem',
              marginBottom: '-1px',
              background: 'transparent',
              border: 'none',
              borderBottom: active ? '2px solid #1a1a1a' : '2px solid transparent',
              color: active ? '#1a1a1a' : 'var(--text-secondary)',
              fontSize: '0.9rem',
              fontWeight: active ? 800 : 600,
              cursor: 'pointer',
            }}
          >
            <Icon size={16} />
            {label}
            {id === 'event' && eventOn && <span className="dash-tab-dot" aria-label="진행 중" />}
          </button>
        );
      })}
    </div>
    <MobileAccountButtons />
    </div>
  );
}

interface ProgressSummaryProps {
  xp: number;
  solvedCount: number;
  totalCount: number;
  completionRate: number;
  streak: number;
  unlockedBadges: number;
  totalBadges: number;
  onOpenGrowth: () => void;
}

// 홈's one card of numbers: what the old four stat tiles showed, plus the tier.
// The full breakdown lives on 내 성장.
function ProgressSummary({ xp, solvedCount, totalCount, completionRate, streak, unlockedBadges, totalBadges, onOpenGrowth }: ProgressSummaryProps) {
  const tier = tierFor(xp);
  const next = nextTier(tier);
  const tierPct = next ? ((xp - tier.minXp) / (next.minXp - tier.minXp)) * 100 : 100;
  const stats = [
    { label: '해결한 문제', value: `${solvedCount}`, sub: `/ ${totalCount} · ${completionRate}%` },
    { label: '연속 학습', value: `${streak}일`, sub: '' },
    { label: '뱃지', value: `${unlockedBadges}`, sub: `/ ${totalBadges}` },
  ];
  return (
    <div className="glass-card" style={{ padding: '1.75rem', borderRadius: '0px', display: 'flex', flexDirection: 'column', gap: '1.25rem', borderTop: `4px solid ${tier.color}` }}>
      <h3 style={{ fontSize: '0.95rem', fontWeight: '700', letterSpacing: '0.05em' }}>📈 내 현황</h3>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div style={{ width: '52px', height: '52px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.7rem', background: '#f4f4f6', border: '1px solid var(--border-subtle)' }}>
          {tier.icon}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '1.15rem', fontWeight: 800, color: tier.color }}>{tier.name}</span>
            <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#1a1a1a', fontFamily: 'var(--font-mono)' }}>Lv.{levelFor(xp)}</span>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)' }}>{xp.toLocaleString()} XP</span>
          </div>
          <div style={{ height: '6px', background: '#ececee', marginTop: '0.45rem' }}>
            <div style={{ height: '100%', width: `${tierPct}%`, background: tier.color }} />
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '0.3rem', fontWeight: 600 }}>
            {next ? `${next.icon} ${next.name}까지 ${(next.minXp - xp).toLocaleString()} XP` : '최고 등급이에요!'}
          </div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
        {stats.map((st, i) => (
          <div key={st.label} style={{ padding: '0.85rem 0.5rem', borderLeft: i > 0 ? '1px solid var(--border-subtle)' : 'none', textAlign: 'center' }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '0.25rem' }}>{st.label}</div>
            <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#1a1a1a' }}>
              {st.value}
              {st.sub && <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, marginLeft: '0.2rem' }}>{st.sub}</span>}
            </div>
          </div>
        ))}
      </div>
      <button className="btn-secondary" onClick={onOpenGrowth} style={{ justifyContent: 'center', width: '100%' }}>
        등급 · 칭호 · 뱃지 자세히 보기
        <ChevronRight size={14} />
      </button>
    </div>
  );
}

function LandingSiteCard() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(LANDING_SITE_URL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard access can be refused (permission, or a non-secure
      // context). The address is visible next to the button either way, so
      // there is nothing to recover -- just don't claim it was copied.
    }
  };

  return (
    <div
      className="glass-card"
      style={{
        padding: '1.5rem 1.75rem',
        borderRadius: '0px',
        display: 'flex',
        alignItems: 'center',
        gap: '1.5rem',
        flexWrap: 'wrap',
      }}
    >
      <div style={{ flex: '1 1 300px', minWidth: 0 }}>
        <h3
          style={{
            fontSize: '0.95rem',
            fontWeight: '700',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            letterSpacing: '0.05em',
            marginBottom: '0.4rem',
          }}
        >
          <ExternalLink size={16} /> 소개 페이지
        </h3>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
          PyQuests가 어떤 사이트인지 한 페이지로 정리해뒀습니다.
        </p>
        <code
          style={{
            display: 'inline-block',
            marginTop: '0.6rem',
            fontSize: '0.76rem',
            fontFamily: 'var(--font-mono)',
            color: '#1a1a1a',
            background: '#f4f4f6',
            border: '1px solid var(--border-subtle)',
            padding: '0.2rem 0.5rem',
            wordBreak: 'break-all',
          }}
        >
          {LANDING_SITE_URL.replace('https://', '')}
        </code>
      </div>

      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
        <button
          onClick={copy}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: 'transparent',
            border: '1px solid #1a1a1a',
            color: '#1a1a1a',
            fontSize: '0.8rem',
            fontWeight: '700',
            padding: '0.6rem 0.9rem',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? '복사했어요' : '주소 복사'}
        </button>
        <a
          href={LANDING_SITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: '#1a1a1a',
            border: '1px solid #1a1a1a',
            color: '#ffffff',
            fontSize: '0.8rem',
            fontWeight: '700',
            padding: '0.6rem 0.9rem',
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          열어 보기 <ChevronRight size={14} />
        </a>
      </div>
    </div>
  );
}

export default function Dashboard({
  problems,
  solvedIds,
  streak,
  onNavigateToProblems,
  onSelectProblem,
  sandboxRunCount,
  onUnlockAll,
  onNavigateToChangelog,
  onNavigateToBoard,
  onNavigateToContest,
}: DashboardProps) {
  const { user, profile, recentActivity } = useAuth();
  const [tab, setTab] = useState<DashboardTab>(readDashboardTab);
  const selectTab = (next: DashboardTab) => {
    setTab(next);
    try {
      localStorage.setItem(DASHBOARD_TAB_KEY, next);
    } catch {
      // Storage blocked: the tab just won't be remembered.
    }
  };
  // UI convenience only; the admin stats come from a view anyone may read,
  // and board moderation is enforced by RLS.
  const isMasterAdmin = profile?.is_admin === true;

  // 관리자 전용 통계 (전체 회원수 / 활동 회원 / 해결 분포)
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null);
  useEffect(() => {
    if (!isMasterAdmin) return;
    let cancelled = false;
    fetchAdminStats().then((stats) => {
      if (!cancelled) setAdminStats(stats);
    });
    return () => {
      cancelled = true;
    };
  }, [isMasterAdmin]);

  const [clientErrors, setClientErrors] = useState<ClientErrorRow[] | null | undefined>(undefined);
  useEffect(() => {
    if (!isMasterAdmin) return;
    let cancelled = false;
    fetchClientErrors().then((rows) => {
      if (!cancelled) setClientErrors(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [isMasterAdmin]);

  // 실시간 풀이 피드: 가장 최근 1건만 표시
  const currentActivity = recentActivity[0];

  // 코딩 트리비아: 방문할 때마다 무작위로 하나 뽑고, 버튼으로 다시 뽑을 수 있음
  const [triviaIndex, setTriviaIndex] = useState<number>(() => Math.floor(Math.random() * triviaItems.length));
  const currentTrivia = triviaItems[triviaIndex];
  const rerollTrivia = () => {
    setTriviaIndex((prev) => {
      if (triviaItems.length <= 1) return prev;
      let next = Math.floor(Math.random() * triviaItems.length);
      while (next === prev) next = Math.floor(Math.random() * triviaItems.length);
      return next;
    });
  };

  // Stats calculations
  const totalCount = problems.length;
  const solvedCount = solvedIds.length;
  const completionRate = totalCount > 0 ? Math.round((solvedCount / totalCount) * 100) : 0;
  const xp = totalXp(problems, solvedIds);

  const basicProblems = problems.filter((p) => p.difficulty === 'basic');
  const basicSolved = basicProblems.filter((p) => solvedIds.includes(p.id));

  const interProblems = problems.filter((p) => p.difficulty === 'intermediate');
  const interSolved = interProblems.filter((p) => solvedIds.includes(p.id));

  const advProblems = problems.filter((p) => p.difficulty === 'advanced');
  const advSolved = advProblems.filter((p) => solvedIds.includes(p.id));

  const expertProblems = problems.filter((p) => p.difficulty === 'expert');
  const expertSolved = expertProblems.filter((p) => solvedIds.includes(p.id));

  // Determine next recommended problem
  const nextProblem = problems.find((p) => !solvedIds.includes(p.id));
  // Logged in and past the first problem: greet by name instead of pitching the site.
  const returning = !!user && !isMasterAdmin && solvedCount > 0;
  const myName = profile?.display_name || user?.email?.split('@')[0] || '러너';

  // Scope badge counting to a single language so adding SQL/Java problems doesn't
  // silently inflate Python-named badges (or vice versa). Problems without an
  // explicit `language` field are treated as Python (the original 99 problems).
  const problemsByLanguage = (lang: 'python' | 'sql' | 'java' | 'js' | 'c') =>
    problems.filter((p) => (p.language || 'python') === lang);
  const solvedIdsByLanguage = (lang: 'python' | 'sql' | 'java' | 'js' | 'c') => {
    const ids = new Set(problemsByLanguage(lang).map((p) => p.id));
    return solvedIds.filter((id) => ids.has(id));
  };

  const pythonSolvedIds = solvedIdsByLanguage('python');
  const pythonAdvSolved = problemsByLanguage('python').filter(
    (p) => p.difficulty === 'advanced' && solvedIds.includes(p.id)
  );
  const sqlSolvedCount = solvedIdsByLanguage('sql').length;
  const javaSolvedCount = solvedIdsByLanguage('java').length;
  const jsSolvedCount = solvedIdsByLanguage('js').length;
  const cSolvedCount = solvedIdsByLanguage('c').length;

  // Badge data
  const badges = [
    {
      id: 'novice',
      name: '파이썬 스타터',
      description: '파이썬 문제를 첫 번째로 해결하세요.',
      icon: '🌱',
      color: '#1a1a1a',
      shadow: 'none',
      unlocked: pythonSolvedIds.length >= 1,
    },
    {
      id: 'operator_master',
      name: '연산의 귀재',
      description: '연산자 카테고리 문제를 5개 이상 해결하세요.',
      icon: '🔢',
      color: '#1a1a1a',
      shadow: 'none',
      unlocked: pythonSolvedIds.filter(id => id.includes('part3')).length >= 5,
    },
    {
      id: 'conditional_master',
      name: '조건의 지배자',
      description: '조건문 카테고리 문제를 5개 이상 해결하세요.',
      icon: '🔄',
      color: '#1a1a1a',
      shadow: 'none',
      unlocked: pythonSolvedIds.filter(id => id.includes('part4')).length >= 5,
    },
    {
      id: 'structure_master',
      name: '자료구조 컬렉터',
      description: '리스트/튜플/딕셔너리 문제를 10개 이상 해결하세요.',
      icon: '🔍',
      color: '#1a1a1a',
      shadow: 'none',
      unlocked: pythonSolvedIds.filter(id => id.includes('part5') || id.includes('part6') || id.includes('part9')).length >= 10,
    },
    {
      id: 'advanced_wizard',
      name: '파이썬 마스터',
      description: '파이썬 고급 단계 문제를 5개 이상 해결하세요.',
      icon: '🧙‍♂️',
      color: '#1a1a1a',
      shadow: 'none',
      unlocked: pythonAdvSolved.length >= 5,
    },
    {
      id: 'challenge_solver',
      name: '챌린지 정복자',
      description: '챌린지 단계 문제를 5개 이상 해결하세요.',
      icon: '🏆',
      color: '#1a1a1a',
      shadow: 'none',
      unlocked: expertSolved.length >= 5,
    },
    {
      id: 'sql_explorer',
      name: 'SQL 탐험가',
      description: 'SQL 문제를 5개 이상 해결하세요.',
      icon: '🗄️',
      color: '#1a1a1a',
      shadow: 'none',
      unlocked: sqlSolvedCount >= 5,
    },
    {
      id: 'java_starter',
      name: '자바 입문자',
      description: 'Java 문제를 5개 이상 해결하세요.',
      icon: '☕',
      color: '#1a1a1a',
      shadow: 'none',
      unlocked: javaSolvedCount >= 5,
    },
    {
      id: 'js_coder',
      name: '자바스크립트 코더',
      description: 'JavaScript 문제를 5개 이상 해결하세요.',
      icon: '⚡',
      color: '#1a1a1a',
      shadow: 'none',
      unlocked: jsSolvedCount >= 5,
    },
    {
      id: 'c_starter',
      name: 'C 입문자',
      description: 'C 문제를 5개 이상 해결하세요.',
      icon: '🛠️',
      color: '#1a1a1a',
      shadow: 'none',
      unlocked: cSolvedCount >= 5,
    },
    {
      id: 'sandbox_explorer',
      name: '샌드박스 개척자',
      description: '코드 플레이그라운드에서 코드를 실행해 보세요.',
      icon: '🪐',
      color: '#1a1a1a',
      shadow: 'none',
      unlocked: sandboxRunCount >= 1,
    },
  ];

  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;

  // Simple Helper component for Circular Progress SVG
  const CircularProgress = ({
    solved,
    total,
    color,
    label,
  }: {
    solved: number;
    total: number;
    color: string;
    label: string;
  }) => {
    const radius = 35;
    const circumference = 2 * Math.PI * radius;
    const percentage = total > 0 ? solved / total : 0;
    const strokeDashoffset = circumference - percentage * circumference;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
        <div style={{ position: 'relative', width: '85px', height: '85px' }}>
          <svg style={{ transform: 'rotate(-90deg)', width: '85px', height: '85px' }}>
            <circle
              cx="42.5"
              cy="42.5"
              r={radius}
              stroke="#f4f4f6"
              strokeWidth="4"
              fill="transparent"
            />
            <circle
              cx="42.5"
              cy="42.5"
              r={radius}
              stroke={color}
              strokeWidth="4"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="square" // Minimal square ends
              style={{ transition: 'stroke-dashoffset 0.8s ease-in-out' }}
            />
          </svg>
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              fontSize: '0.85rem',
              fontWeight: '700',
              fontFamily: 'var(--font-mono)',
              color: '#1a1a1a',
            }}
          >
            {solved}/{total}
          </div>
        </div>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '600', letterSpacing: '0.05em' }}>{label}</span>
      </div>
    );
  };

  const latestChangelogEntry = changelogEntries[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', flex: 1 }}>
      <DashboardTabBar tab={tab} onChange={selectTab} />

      {tab === 'home' && (
        <>
          {/* 과정 대항전: open to everyone, at the very top while one is on. */}
          <ContestBoard onOpenClassView={() => onNavigateToContest?.()} />


          {/* Changelog Callout -- first thing on the dashboard so users landing
              on the home screen know an update log exists at all, not just
              people who happen to open the 더보기 panel. */}
          {latestChangelogEntry && onNavigateToChangelog && (
            <button
              onClick={onNavigateToChangelog}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                width: '100%',
                padding: '0.65rem 1rem',
                background: '#1a1a1a',
                border: 'none',
                borderRadius: '0px',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <Megaphone size={15} style={{ color: '#ffffff', flexShrink: 0 }} />
              <span style={{ fontSize: '0.78rem', fontWeight: '700', color: '#ffffff', flexShrink: 0 }}>업데이트 소식</span>
              <span
                style={{
                  fontSize: '0.78rem',
                  color: 'rgba(255,255,255,0.75)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  flex: 1,
                  minWidth: 0,
                }}
              >
                {latestChangelogEntry.title}
              </span>
              <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.75)', flexShrink: 0 }}>자세히 보기 →</span>
            </button>
          )}

          {/* Welcome Banner. Someone who has started gets their name, where they
              stand and a way straight back in; the pitch is for newcomers. */}
          <div
            className="glass-card"
            style={{
              padding: returning ? '1.5rem 1.75rem' : '2.5rem',
              borderRadius: '0px',
              background: isMasterAdmin ? 'linear-gradient(135deg, #fffcf0 0%, #f4f4f6 100%)' : '#ffffff',
              border: isMasterAdmin ? '1px solid #a66908' : '1px solid var(--border-subtle)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1.5rem',
            }}
          >
            <div>
              {isMasterAdmin && (
                 <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: '#a66908',
                    display: 'block',
                    marginBottom: '0.5rem',
                  }}
                >
                  👑 MASTER ADMIN ACCOUNT
                </span>
              )}
              <h2
                style={{
                  fontSize: '1.6rem',
                  fontWeight: '700',
                  fontFamily: 'var(--font-display)',
                  marginBottom: '0.5rem',
                  color: '#1a1a1a',
                  letterSpacing: '0.02em',
                }}
              >
                {isMasterAdmin ? '안녕하세요, 차니 마스터님! 👑' : returning ? `안녕하세요, ${myName}님!` : '안녕하세요, 러너님!'}
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', maxWidth: '580px', lineHeight: '1.6' }}>
                {isMasterAdmin
                  ? `${user?.email ?? '관리자'} 관리자 전용 모드입니다. 아래 버튼을 눌러 모든 문제 클리어 및 뱃지 전체 해금을 1초 만에 실행하실 수 있습니다.`
                  : returning
                    ? `${streak > 0 ? `🔥 ${streak}일 연속 학습 중이에요.` : '오늘 한 문제로 연속 학습을 시작해 보세요.'} 지금까지 ${solvedCount}문제를 풀었어요.`
                    : '기초부터 차근차근 고급 개념까지! PyQuests와 함께 다양한 프로그래밍 언어를 브라우저에서 직접 실행하며 코딩 마스터 지름길을 걸어보세요.'}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {isMasterAdmin && onUnlockAll && (
                <button
                  onClick={() => {
                    if (window.confirm(`모든 문제(${totalCount}개)를 해결 완료하고 모든 학습 뱃지를 해금하시겠습니까?`)) {
                      onUnlockAll();
                    }
                  }}
                  style={{
                    background: isMasterAdmin ? '#1a1a1a' : '#ffffff',
                    border: '1px solid #1a1a1a',
                    color: isMasterAdmin ? '#ffffff' : '#1a1a1a',
                    padding: '0.7rem 1rem',
                    fontSize: '0.8rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  {isMasterAdmin ? '👑 마스터 모드: 모든 문제 풀기 & 뱃지 해금' : '⚡ 모든 문제 풀기 & 뱃지 전체 해금'}
                </button>
              )}
              {returning && nextProblem ? (
                <button className="btn-primary" onClick={() => onSelectProblem(nextProblem)}>
                  <BookOpen size={15} />
                  이어서 풀기
                  <ChevronRight size={14} />
                </button>
              ) : (
                <button className="btn-primary" onClick={() => onNavigateToProblems()}>
                  <BookOpen size={15} />
                  학습 시작하기
                  <ChevronRight size={14} />
                </button>
              )}
            </div>
          </div>

          {/* The pet and the seasonal events live on 이벤트; this points there. */}
          <button type="button" className="dash-event-strip" onClick={() => selectTab('event')}>
            <span className="dash-event-strip-icon">🎁</span>
            <span className="dash-event-strip-text">
              <b>이벤트</b>
              {seasonalEventOn() ? ' · 12월 연속 학습 챌린지 진행 중' : ''} · 코딩 펫 「비트」에게 밥 주기
            </span>
            <span className="dash-event-strip-go">보러 가기 →</span>
          </button>

          {/* Admin Stats (관리자 전용) */}
          {isMasterAdmin && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h3 style={{ fontSize: '0.85rem', fontWeight: '700', letterSpacing: '0.05em', color: 'var(--text-secondary)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Users size={15} /> 관리자 통계
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem', borderRadius: '0px' }}>
                  <div style={{ width: '44px', height: '44px', borderRadius: '0px', background: '#f4f4f6', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Users style={{ color: '#1a1a1a' }} size={20} />
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', fontWeight: '600', letterSpacing: '0.05em' }}>전체 회원수</span>
                    <span style={{ fontSize: '1.4rem', fontWeight: '700', color: '#1a1a1a' }}>
                      {adminStats ? adminStats.total : '···'} <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>명</span>
                    </span>
                  </div>
                </div>

                <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem', borderRadius: '0px' }}>
                  <div style={{ width: '44px', height: '44px', borderRadius: '0px', background: '#f4f4f6', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Activity style={{ color: '#1a1a1a' }} size={20} />
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', fontWeight: '600', letterSpacing: '0.05em' }}>활동 회원 (1문제+)</span>
                    <span style={{ fontSize: '1.4rem', fontWeight: '700', color: '#1a1a1a' }}>
                      {adminStats ? adminStats.active : '···'} <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>명</span>
                    </span>
                  </div>
                </div>

                <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem', borderRadius: '0px' }}>
                  <div style={{ width: '44px', height: '44px', borderRadius: '0px', background: '#f4f4f6', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <TrendingUp style={{ color: '#1a1a1a' }} size={20} />
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', fontWeight: '600', letterSpacing: '0.05em' }}>평균 해결 문제 수</span>
                    <span style={{ fontSize: '1.4rem', fontWeight: '700', color: '#1a1a1a' }}>
                      {adminStats ? adminStats.avgSolved.toFixed(1) : '···'} <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>개</span>
                    </span>
                  </div>
                </div>
              </div>

              <AdminMemberList />

              {/* Browser-reported save failures: the thing that went unnoticed for weeks. */}
              <div className="glass-card" style={{ padding: '1.25rem 1.5rem', borderRadius: '0px', border: clientErrors && clientErrors.length ? '1px solid #cf222e' : undefined }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: '700', color: '#1a1a1a', marginBottom: '0.6rem' }}>저장 실패 (최근 7일)</h4>
                {clientErrors === undefined ? (
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>불러오는 중…</span>
                ) : clientErrors === null ? (
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>집계를 불러올 수 없어요 (migration 006 적용 전이면 정상).</span>
                ) : clientErrors.length === 0 ? (
                  <span style={{ fontSize: '0.85rem', color: '#1a7f37', fontWeight: 700 }}>✓ 실패한 저장이 없어요</span>
                ) : (
                  <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.8rem', lineHeight: 1.7 }}>
                    {clientErrors.map((e) => (
                      <li key={e.kind}>
                        <b style={{ color: '#cf222e' }}>{ERROR_KIND_LABELS[e.kind] ?? e.kind} {e.count}건</b> · {e.users}명 · 마지막 {new Date(e.last_at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}
                        {e.detail && <div style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.72rem', wordBreak: 'break-all' }}>{e.detail}</div>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="glass-card" style={{ padding: '1.75rem', borderRadius: '0px' }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: '700', color: '#1a1a1a', marginBottom: '1.25rem', letterSpacing: '0.02em' }}>
                  회원별 문제 해결 분포
                </h4>
                {adminStats ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                    {(() => {
                      const max = Math.max(...adminStats.buckets.map((b) => b.count), 1);
                      const colors = ['#86b6ef', '#5598e7', '#2a78d6', '#1c5cab', '#104281'];
                      return adminStats.buckets.map((b, i) => (
                        <div key={b.label} title={`${b.label}: ${b.count}명`} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', width: '56px', flexShrink: 0, fontWeight: '600' }}>{b.label}</span>
                          <div style={{ flex: 1, height: '20px', background: 'var(--bg-dark)' }}>
                            <div
                              style={{
                                height: '100%',
                                width: `${(b.count / max) * 100}%`,
                                background: colors[i],
                                borderRadius: '0 4px 4px 0',
                                transition: 'width 0.4s ease-out',
                              }}
                            />
                          </div>
                          <span style={{ fontSize: '0.78rem', fontWeight: '700', color: '#1a1a1a', width: '28px', textAlign: 'right', flexShrink: 0 }}>{b.count}</span>
                        </div>
                      ));
                    })()}
                  </div>
                ) : (
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>불러오는 중...</span>
                )}
              </div>
            </div>
          )}

          {/* Next problem + my progress at a glance */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
            {/* Recommended Challenge */}
            <div className="glass-card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderRadius: '0px' }}>
              <div>
                <h3 style={{ fontSize: '0.95rem', fontWeight: '700', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', letterSpacing: '0.05em' }}>
                  🎯 다음 학습 추천
                </h3>
                {nextProblem ? (
                  <div
                    style={{
                      background: '#fcfcfc',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '0px',
                      padding: '1.25rem',
                      marginBottom: '1.5rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                      <span className={`badge badge-${nextProblem.difficulty}`}>{nextProblem.difficulty === 'basic' ? '기초' : nextProblem.difficulty === 'intermediate' ? '중급' : '고급'}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: '600' }}>{nextProblem.category}</span>
                    </div>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: '700', marginBottom: '0.5rem', color: '#1a1a1a' }}>{nextProblem.title}</h4>
                    <p
                      style={{
                        fontSize: '0.8rem',
                        color: 'var(--text-secondary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        lineHeight: '1.5',
                      }}
                    >
                      {nextProblem.description}
                    </p>
                  </div>
                ) : (
                  <div
                    style={{
                      background: '#fafafa',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '0px',
                      padding: '1.5rem',
                      textAlign: 'center',
                      marginBottom: '1.5rem',
                      color: '#1a1a1a',
                      fontWeight: '700',
                      fontSize: '0.85rem',
                      letterSpacing: '0.02em',
                    }}
                  >
                    🎉 모든 문제를 전부 해결하셨습니다! 파이썬 마스터 등극!
                  </div>
                )}
              </div>
              {nextProblem && (
                <button
                  className="btn-primary"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={() => onSelectProblem(nextProblem)}
                >
                  지금 도전하기
                  <ChevronRight size={15} />
                </button>
              )}
            </div>

            <ProgressSummary
              xp={xp}
              solvedCount={solvedCount}
              totalCount={totalCount}
              completionRate={completionRate}
              streak={streak}
              unlockedBadges={unlockedBadgesCount}
              totalBadges={badges.length}
              onOpenGrowth={() => selectTab('growth')}
            />
          </div>

          {/* Live Solve Activity Feed -- always mounted (not just while there's
              something to show), so it reads as a permanent fixture rather than
              a transient toast that flashes and disappears. Rotates through the
              last few solves when there's more than one. */}
          {currentActivity && (
          <div
            className="glass-card"
            style={{
              padding: '0.85rem 1.25rem',
              borderRadius: '0px',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              background: '#f0fff4',
              border: '1px solid #b8e6c8',
            }}
          >
            <span style={{ fontSize: '1.1rem', flexShrink: 0 }}>🎉</span>
            <p
              style={{
                fontSize: '0.84rem',
                color: '#1a1a1a',
                margin: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              <strong>{currentActivity.displayName}</strong>님이 방금{' '}
              <strong>'{currentActivity.problemTitle}'</strong> 문제를 풀었어요!
            </p>
          </div>
          )}

          <InstallAppBanner />

          {/* Extras, kept small at the bottom */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
            {/* Coding Trivia Card */}
            <div
              className="glass-card"
              style={{
                padding: '1.5rem 1.75rem',
                borderRadius: '0px',
                display: 'flex',
                alignItems: 'center',
                gap: '1.25rem',
                flexWrap: 'wrap',
                background: '#fffcf0',
                border: '1px solid #f0e4b8',
              }}
            >
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  flexShrink: 0,
                  background: '#fff3d1',
                  border: '1px solid #e8c766',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Lightbulb size={20} style={{ color: '#a66908' }} />
              </div>
              <div style={{ flex: 1, minWidth: '260px' }}>
                <div style={{ fontSize: '0.68rem', fontWeight: '700', color: '#a66908', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '0.3rem' }}>
                  💡 코딩 트리비아
                </div>
                <p style={{ fontSize: '0.88rem', color: '#1a1a1a', lineHeight: '1.5' }}>
                  <span style={{ marginRight: '0.4rem' }}>{currentTrivia.emoji}</span>
                  {currentTrivia.text}
                </p>
              </div>
              <button
                onClick={rerollTrivia}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e8c766',
                  color: '#a66908',
                  padding: '0.5rem 0.9rem',
                  fontSize: '0.78rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  flexShrink: 0,
                }}
              >
                <Shuffle size={14} />
                다른 상식 보기
              </button>
            </div>

            <LandingSiteCard />

          </div>
        </>
      )}

      {tab === 'event' && (
        <>
          {/* 모두의 트리, Dec 21–25 only */}
          <ChristmasTree solvedIds={solvedIds} onSelectProblem={onSelectProblem} onNavigateToProblems={() => onNavigateToProblems()} />

          {/* 코딩 펫: grows with solves, hungry when you stop */}
          <CodePet problems={problems} solvedIds={solvedIds} onSelectProblem={onSelectProblem} />

          {/* 12월 연속 학습 챌린지 (hidden outside the event window) */}
          <WinterChallengeCard onNavigateToBoard={onNavigateToBoard} />

          {!seasonalEventOn() && (
            <p className="dash-event-empty">지금 진행 중인 시즌 이벤트는 없어요. 새 이벤트가 열리면 여기에 나와요.</p>
          )}
        </>
      )}

      {tab === 'growth' && (
        <>
          {/* XP, level and tier */}
          <LevelCard problems={problems} solvedIds={solvedIds} />

          {/* Level Breakdown Progress */}
          <div className="glass-card" style={{ padding: '1.75rem', borderRadius: '0px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: '700', marginBottom: '1.5rem', letterSpacing: '0.05em' }}>📊 파트별 성취도</h3>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-around',
                alignItems: 'center',
                height: 'calc(100% - 3rem)',
                minHeight: '130px',
              }}
            >
              <CircularProgress solved={basicSolved.length} total={basicProblems.length} color="#0f766e" label="기초" />
              <CircularProgress solved={interSolved.length} total={interProblems.length} color="#a66908" label="중급" />
              <CircularProgress solved={advSolved.length} total={advProblems.length} color="#cf222e" label="고급" />
              <CircularProgress solved={expertSolved.length} total={expertProblems.length} color="#1a1a1a" label="챌린지" />
            </div>
          </div>

          {/* Learning Roadmap */}
          <LearningRoadmap problems={problems} solvedIds={solvedIds} onNavigate={onNavigateToProblems} />

          {/* Badges Section */}
          <div className="glass-card" style={{ padding: '1.75rem', borderRadius: '0px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: '700', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', letterSpacing: '0.05em' }}>
              🏅 학습 뱃지 리스트
            </h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: '1rem',
              }}
            >
              {badges.map((badge) => (
                <div
                  key={badge.id}
                  style={{
                    background: badge.unlocked ? '#ffffff' : '#fcfcfc',
                    border: badge.unlocked ? '1px solid #1a1a1a' : '1px solid var(--border-subtle)',
                    borderRadius: '0px',
                    padding: '1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    opacity: badge.unlocked ? 1 : 0.5,
                    transition: 'all 0.3s ease',
                  }}
                >
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '0px', // Stark style
                      background: badge.unlocked ? '#1a1a1a' : '#eaeaea',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.3rem',
                      flexShrink: 0,
                    }}
                  >
                    {badge.icon}
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.85rem', fontWeight: '700', color: '#1a1a1a', letterSpacing: '0.02em' }}>
                      {badge.name}
                    </h4>
                    <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '0.15rem', lineHeight: '1.4' }}>
                      {badge.description}
                    </p>
                    <span
                      style={{
                        fontSize: '0.65rem',
                        fontWeight: '700',
                        color: badge.unlocked ? '#0f766e' : 'var(--text-muted)',
                        display: 'block',
                        marginTop: '0.25rem',
                      }}
                    >
                      {badge.unlocked ? '획득 완료' : '미획득'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </>
      )}

      {tab === 'ranking' && <LeaderboardWidget />}
    </div>
  );
}

function LeaderboardWidget() {
  const { leaderboard, isConfigured, setAuthModalOpen, user, profile } = useAuth();
  const selfEquipped = useSelfEquipped();
  const [profileEditOpen, setProfileEditOpen] = useState(false);
  const [inspectTarget, setInspectTarget] = useState<AvatarInspectTarget | null>(null);
  const [mode, setMode] = useState<RankingMode>('all');
  // The weekly tab is shown to admins only. This hides the tab, it doesn't
  // protect the data: weekly_leaderboard_public stays readable, the same way
  // the admin stats view is (see isMasterAdmin above).
  const isAdmin = profile?.is_admin === true;
  const rankingTabs = RANKING_TABS.filter((tab) => tab.id !== 'week' || isAdmin);
  // Signing out of the admin account while on that tab falls back to 전체.
  useEffect(() => {
    if (mode === 'week' && !isAdmin) setMode('all');
  }, [mode, isAdmin]);
  const [filteredList, setFilteredList] = useState<LeaderboardUser[]>([]);
  const [isLoadingFiltered, setIsLoadingFiltered] = useState(false);

  useEffect(() => {
    if (mode === 'all') return;
    let cancelled = false;
    setIsLoadingFiltered(true);
    fetchFilteredLeaderboard(mode).then((result) => {
      if (!cancelled) {
        setFilteredList(result);
        setIsLoadingFiltered(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [mode]);

  const displayList = mode === 'all' ? leaderboard : filteredList;

  const isSelfUser = (item: any) => {
    if (user && item.id === user.id) return true;
    const lastId = localStorage.getItem('pyquests_last_user_id') || 'local_runner';
    const lastEmail = localStorage.getItem('pyquests_last_user_email');
    if (item.id === lastId) return true;
    if (lastEmail && item.email === lastEmail) return true;
    if (!user && (item.id === 'local_runner' || item.display_name === '나 (게스트 러너)' || item.display_name === '나')) return true;
    return false;
  };

  return (
    <div className="glass-card" style={{ padding: '1.75rem', borderRadius: '0px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem', letterSpacing: '0.05em' }}>
          🔥 글로벌 명예의 전당 (실시간 랭킹)
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {user ? (
            <button
              onClick={() => setProfileEditOpen(true)}
              style={{
                background: 'transparent',
                border: '1px solid var(--border-subtle)',
                color: '#1a1a1a',
                fontSize: '0.75rem',
                fontWeight: '700',
                padding: '0.3rem 0.6rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
              }}
            >
              <Edit3 size={12} />
              닉네임 변경
            </button>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#0969da',
                fontSize: '0.75rem',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              내 순위 등록하기 (로그인)
            </button>
          )}
        </div>
      </div>

      {isConfigured && (
        <div className="docs-category-tabs" style={{ display: 'flex', gap: '0.4rem', marginBottom: '1rem', overflowX: 'auto' }}>
          {rankingTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setMode(tab.id)}
              style={{
                flexShrink: 0,
                padding: '0.4rem 0.85rem',
                fontSize: '0.75rem',
                fontWeight: '700',
                background: mode === tab.id ? '#1a1a1a' : '#ffffff',
                color: mode === tab.id ? '#ffffff' : 'var(--text-secondary)',
                border: '1px solid #1a1a1a',
                cursor: 'pointer',
              }}
            >
              {tab.label}
              {tab.id === 'week' && <span style={{ marginLeft: '0.3rem', fontSize: '0.65rem', opacity: 0.7 }}>관리자</span>}
            </button>
          ))}
        </div>
      )}

      {!isConfigured ? (
        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', padding: '1rem', background: '#f4f4f6' }}>
          클라우드 데이터베이스 연동 시 전체 러너들의 실시간 문제 해결 및 스트릭 랭킹이 여기에 표시됩니다.
        </div>
      ) : isLoadingFiltered ? (
        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', padding: '1rem', textAlign: 'center' }}>
          불러오는 중...
        </div>
      ) : displayList.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {displayList.map((item, index) => {
            const isSelf = isSelfUser(item);
            const tier = tierFor(item.tier_xp ?? item.xp ?? 0);
            const title = titleById(item.title_id);
            const rowEquipped = isSelf
              ? selfEquipped
              : (item.avatar_equipped ?? null);
            const openInspect = () =>
              setInspectTarget({
                userId: item.id,
                displayName: item.display_name,
                equipped: rowEquipped,
                xp: item.xp ?? 0,
                tierXp: item.tier_xp ?? item.xp ?? 0,
                solvedCount: item.solved_count,
                streak: item.streak,
                titleId: item.title_id,
                nameColor: item.name_color,
                rank: index + 1,
                isSelf,
              });
            return (
              <div
                key={item.id || index}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.65rem 1rem',
                  background: isSelf ? '#f4fbf7' : '#ffffff',
                  border: isSelf ? '1px solid #1a1a1a' : '1px solid var(--border-subtle)',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontWeight: '800',
                      fontSize: '0.9rem',
                      color: index === 0 ? '#a66908' : index === 1 ? '#57606a' : index === 2 ? '#8c959f' : 'var(--text-muted)',
                      minWidth: '24px',
                    }}
                  >
                    #{index + 1}
                  </span>
                  <MiniAvatarBadge
                    equipped={rowEquipped}
                    size={38}
                    highlight={isSelf}
                    onClick={openInspect}
                    title={`${item.display_name}님의 캐릭터 코디 보기`}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span title={`${tier.name} 등급`} style={{ fontSize: '0.95rem' }}>{tier.icon}</span>
                    {title && (
                      <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#57606a', background: '#f4f4f6', border: '1px solid var(--border-subtle)', padding: '0.1rem 0.35rem', whiteSpace: 'nowrap' }}>
                        {title.icon} {title.name}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={openInspect}
                      title={`${item.display_name}님의 캐릭터 코디 보기`}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        fontSize: '0.82rem',
                        fontWeight: '800',
                        ...nameStyle(item.name_color),
                      }}
                    >
                      {item.display_name}
                    </button>
                    {isSelf && <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#0969da' }}>(나)</span>}
                    {isSelf && (
                      <button
                        onClick={() => setProfileEditOpen(true)}
                        title="닉네임 수정"
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#6b7280',
                          cursor: 'pointer',
                          padding: '2px',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <Edit3 size={13} />
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.78rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={openInspect}
                    style={{
                      background: '#f8f9fa',
                      border: '1px solid var(--border-subtle)',
                      color: '#1a1a1a',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      padding: '0.2rem 0.45rem',
                      cursor: 'pointer',
                    }}
                  >
                    👗 코디 보기
                  </button>
                  <span style={{ color: '#a66908', fontWeight: '600' }}>🔥 {item.streak}일 연속</span>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: '600' }}>{item.solved_count}문제</span>
                  <span style={{ color: '#1a1a1a', fontWeight: '800', minWidth: '4.5rem', textAlign: 'right' }}>{(item.xp ?? 0).toLocaleString()} XP</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', padding: '1rem', textAlign: 'center' }}>
          {mode === 'all'
            ? '아직 랭킹 정보가 없습니다. 첫 번째로 문제를 풀고 1위에 도전해보세요!'
            : mode === 'week'
            ? '이번 주에 문제를 푼 러너가 아직 없습니다. 첫 번째로 도전해보세요!'
            : `${RANKING_TABS.find((t) => t.id === mode)?.label} 문제를 푼 러너가 아직 없습니다. 첫 번째로 도전해보세요!`}
        </div>
      )}

      <ProfileEditModal
        isOpen={profileEditOpen}
        onClose={() => setProfileEditOpen(false)}
      />

      <AvatarInspectModal
        target={inspectTarget}
        onClose={() => setInspectTarget(null)}
      />
    </div>
  );
}

