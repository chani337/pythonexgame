import { useState, useEffect } from 'react';
import { ClipboardList, LayoutDashboard, BookOpen, Terminal, Music, GraduationCap, MessageCircle, Megaphone, Fingerprint, Menu, X, UserCheck, LogIn, LogOut, PanelLeftClose, PanelLeftOpen, Edit3, Sun, Moon, Smartphone, UserPlus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useContest } from '../contexts/ContestContext';
import { useDarkMode } from '../hooks/useDarkMode';
import { openInstallGuide } from '../utils/installApp';
import { supabase } from '../lib/supabase';
import ProfileEditModal from './ProfileEditModal';
import { AvatarInspectModal, MiniAvatarBadge, useSelfEquipped } from './AvatarShowcase';
import { isWinterDecorSeason } from '../utils/winterEvent';

// 관리자에게만 보이는, 답변 대기 중인 고객센터 문의 수 배지.
function NotificationBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span
      style={{
        position: 'absolute',
        top: '-6px',
        right: '-8px',
        minWidth: '16px',
        height: '16px',
        padding: '0 4px',
        borderRadius: '999px',
        background: 'var(--accent-danger)',
        color: '#ffffff',
        fontSize: '0.62rem',
        fontWeight: '700',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1,
      }}
    >
      {count > 9 ? '9+' : count}
    </span>
  );
}

interface SidebarProps {
  currentView: string;
  onViewChange: (view: string) => void;
  solvedCount: number;
  totalCount: number;
  streak: number;
  // Total XP from every solve. Wardrobe purchases never reduce it.
  xp: number;
}

export default function Sidebar({
  currentView,
  onViewChange,
  solvedCount,
  totalCount,
  streak,
  xp,
}: SidebarProps) {
  const progressPercent = Math.round((solvedCount / totalCount) * 100) || 0;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileEditModalOpen, setProfileEditModalOpen] = useState(false);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const selfEquipped = useSelfEquipped();
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    const saved = localStorage.getItem('pyquests_sidebar_collapsed');
    return saved !== null ? JSON.parse(saved) : false;
  });
  const { isDark, toggleDark } = useDarkMode();

  useEffect(() => {
    localStorage.setItem('pyquests_sidebar_collapsed', JSON.stringify(isCollapsed));
  }, [isCollapsed]);

  const { user, profile, setAuthModalOpen, openAuthModal, signOut } = useAuth();
  // UI convenience only; board_posts RLS is what actually enforces this.
  const isAdmin = profile?.is_admin === true;

  // 답변 대기 중인(status='답변대기') 고객센터 문의 수 -- 관리자가 답변을 달면
  // status가 '답변완료'로 바뀌므로 별도 read/unread 컬럼 없이 그대로 배지로 씀.
  // 뷰를 옮길 때마다(특히 게시판에서 나올 때) 다시 세어 답변 직후 숫자가 바로 줄어들게 함.
  const [pendingBoardCount, setPendingBoardCount] = useState(0);
  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    supabase
      .from('board_posts')
      .select('*', { count: 'exact', head: true })
      .eq('status', '답변대기')
      .then(({ count }) => {
        if (!cancelled) setPendingBoardCount(count || 0);
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin, currentView]);

  // 우리 반 현황 for a class's teachers, 대회 관리 for the admin. The roster
  // functions check the caller themselves; this only decides the menu.
  const { board } = useContest();
  const contestMenu = isAdmin
    ? { id: 'contest', name: '대회 관리', icon: ClipboardList }
    : (board?.mine?.teacher_class_ids.length ?? 0) > 0
      ? { id: 'contest', name: '우리 반 현황', icon: ClipboardList }
      : null;

  const menuItems = [
    { id: 'dashboard', name: '대시보드', icon: LayoutDashboard },
    { id: 'problems', name: '문제 학습', icon: BookOpen },
    { id: 'sandbox', name: '샌드박스', icon: Terminal },
    { id: 'music', name: '코드 음악', icon: Music },
    { id: 'docs', name: '학습 가이드', icon: GraduationCap },
    { id: 'mystery', name: 'SQL 추리 게임', icon: Fingerprint },
    ...(contestMenu ? [contestMenu] : []),
    { id: 'board', name: '고객센터', icon: MessageCircle },
    { id: 'changelog', name: '업데이트', icon: Megaphone },
    // Not a view: opens the install guide over whatever page is showing.
    { id: 'install', name: '앱 설치 방법', icon: Smartphone },
  ];

  return (
    <aside
      style={{
        width: isCollapsed ? '76px' : '250px',
        height: '100vh',
        padding: isCollapsed ? '2.5rem 0.75rem' : '2.5rem 1.5rem',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        borderRight: '1px solid var(--border-subtle)',
        background: '#ffffff',
        flexShrink: 0,
        transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {/* === DESKTOP SIDEBAR === */}
      <div className="sidebar-desktop" style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
        {/* Brand Title & Toggle -- 메뉴가 많아 창 높이를 넘으면 이 영역만 스크롤되고,
            아래 계정 카드(로그아웃)는 항상 화면에 남도록 minHeight: 0으로 줄어들게 함. */}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: isCollapsed ? 'center' : 'space-between',
              marginBottom: '2rem',
              paddingLeft: isCollapsed ? '0' : '0.25rem',
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div
                style={{
                  background: '#1a1a1a',
                  width: '38px',
                  height: '38px',
                  borderRadius: '0px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  position: 'relative',
                }}
              >
                <span style={{ fontSize: '0.85rem', color: '#ffffff', fontWeight: '800', fontFamily: 'var(--font-mono)' }}>Py</span>
                {isWinterDecorSeason() && (
                  <svg
                    className="santa-hat"
                    width="30"
                    height="26"
                    viewBox="0 0 30 26"
                    aria-hidden="true"
                    style={{ position: 'absolute', top: '-15px', right: '-12px', transform: 'rotate(18deg)', pointerEvents: 'none' }}
                  >
                    <path d="M3 20 C6 9 13 3 21 4 C24 5 26 8 26 12 L22 11 C19 11 14 14 12 20 Z" fill="#c0262d" />
                    <rect x="1" y="18" width="16" height="6" rx="3" fill="#ffffff" stroke="#e5e5e5" strokeWidth="0.6" />
                    <circle cx="25.5" cy="13" r="3.2" fill="#ffffff" stroke="#e5e5e5" strokeWidth="0.6" />
                  </svg>
                )}
              </div>
              {!isCollapsed && (
                <div>
                  <h1
                    style={{
                      fontSize: '1.15rem',
                      fontWeight: '700',
                      letterSpacing: '0.05em',
                      color: '#1a1a1a',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    PyQuests
                  </h1>
                  <span style={{ fontSize: '0.62rem', color: 'var(--text-secondary)', display: 'block', marginTop: '1px', letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>
                    코딩 마스터 지름길
                  </span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.15rem' }}>
              <button
                onClick={toggleDark}
                title={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  padding: '0.35rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '0px',
                  transition: 'color 0.2s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = '#1a1a1a')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
              >
                {isDark ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                title={isCollapsed ? '메인 메뉴 펼치기' : '메인 메뉴 접기'}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  padding: '0.35rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '0px',
                  transition: 'color 0.2s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = '#1a1a1a')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
              >
                {isCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
              </button>
            </div>
          </div>

          {/* Navigation Menu */}
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', minHeight: 0, overflowY: 'auto' }}>
            {menuItems.map((item) => {
              const IconComponent = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => (item.id === 'install' ? openInstallGuide() : onViewChange(item.id))}
                  title={isCollapsed ? item.name : undefined}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: isCollapsed ? 'center' : 'flex-start',
                    gap: isCollapsed ? '0' : '1rem',
                    width: '100%',
                    padding: isCollapsed ? '0.85rem 0' : '0.85rem 1rem',
                    background: isActive ? '#1a1a1a' : 'transparent',
                    border: 'none',
                    borderRadius: '0px',
                    color: isActive ? '#ffffff' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontFamily: 'var(--font-display)',
                    fontWeight: isActive ? '600' : '500',
                    fontSize: '0.85rem',
                    letterSpacing: '0.02em',
                    transition: 'all 0.25s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = 'var(--bg-dark)';
                      e.currentTarget.style.color = '#1a1a1a';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = 'var(--text-secondary)';
                    }
                  }}
                >
                  <span style={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}>
                    <IconComponent
                      size={18}
                      style={{
                        color: isActive ? '#ffffff' : 'var(--text-secondary)',
                        transition: 'color 0.2s ease',
                        flexShrink: 0,
                      }}
                    />
                    {item.id === 'board' && <NotificationBadge count={pendingBoardCount} />}
                  </span>
                  {!isCollapsed && <span style={{ whiteSpace: 'nowrap' }}>{item.name}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Account & Progress Indicators */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', flexShrink: 0, paddingTop: '1rem' }}>
          {/* User Account Card */}
          <div
            style={{
              background: '#f4f4f6',
              border: '1px solid var(--border-subtle)',
              padding: isCollapsed ? '0.65rem 0.35rem' : '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: isCollapsed ? 'center' : 'stretch',
              gap: '0.5rem',
            }}
          >
            {user ? (
              <div style={{ textAlign: isCollapsed ? 'center' : 'left' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: isCollapsed ? 'center' : 'space-between', gap: '0.4rem', fontSize: '0.78rem', fontWeight: '700', color: '#1a1a1a' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <MiniAvatarBadge
                      equipped={selfEquipped}
                      size={32}
                      highlight
                      onClick={() => setAvatarModalOpen(true)}
                      title="내 캐릭터 코디 보기"
                    />
                    {!isCollapsed && <span>{profile?.display_name || user.email?.split('@')[0]}</span>}
                  </div>
                  {!isCollapsed && (
                    <button
                      onClick={() => setProfileEditModalOpen(true)}
                      title="닉네임 변경"
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                        padding: '2px 4px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '4px',
                        flexShrink: 0,
                      }}
                    >
                      <Edit3 size={13} />
                    </button>
                  )}
                </div>
                {!isCollapsed && (
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '0.1rem' }}>
                    {user.email}
                  </div>
                )}
                {/* Collapsed, this used to be a bare 12px icon with no
                    border -- on a shared machine the logout has to be
                    findable at a glance, so it reads as a button either way. */}
                <button
                  onClick={() => signOut()}
                  title="로그아웃"
                  aria-label="로그아웃"
                  style={{
                    marginTop: '0.4rem',
                    background: 'transparent',
                    border: isCollapsed ? '1px solid #cf222e' : 'none',
                    color: '#cf222e',
                    fontSize: '0.7rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: isCollapsed ? 'center' : 'flex-start',
                    gap: '0.2rem',
                    padding: isCollapsed ? '0.35rem 0' : 0,
                    width: '100%',
                  }}
                >
                  <LogOut size={isCollapsed ? 15 : 12} /> {!isCollapsed && '로그아웃'}
                </button>
              </div>
            ) : (
              <div style={{ textAlign: isCollapsed ? 'center' : 'left' }}>
                {!isCollapsed && (
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.4rem' }}>
                    계정을 연결하고 클라우드 동기화를 켜세요.
                  </span>
                )}
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="btn-primary"
                  title="로그인 / 회원가입"
                  style={{
                    width: '100%',
                    padding: isCollapsed ? '0.5rem 0' : '0.45rem 0.75rem',
                    fontSize: '0.75rem',
                    justifyContent: 'center',
                  }}
                >
                  <LogIn size={14} /> {!isCollapsed && '로그인 / 회원가입'}
                </button>
              </div>
            )}
          </div>

          {streak > 0 && (
            <div
              title={`${streak}일 연속 달성 중!`}
              style={{
                background: '#fcfcfc',
                border: '1px solid var(--border-subtle)',
                borderRadius: '0px',
                padding: isCollapsed ? '0.5rem 0' : '0.85rem 1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: isCollapsed ? 'center' : 'flex-start',
                gap: '0.75rem',
              }}
            >
              <div style={{ fontSize: '1.1rem' }}>🔥</div>
              {!isCollapsed && (
                <div>
                  <span
                    style={{
                      fontSize: '0.65rem',
                      color: '#a66908',
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      display: 'block',
                      letterSpacing: '0.02em',
                    }}
                  >
                    연속 해결 스트릭
                  </span>
                  <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#1a1a1a' }}>{streak}일 연속 달성 중!</span>
                </div>
              )}
            </div>
          )}

          {/* Global Progress Bar */}
          <div
            title={`학습 진척도: ${progressPercent}% (${solvedCount}/${totalCount})`}
            style={{
              background: '#fcfcfc',
              border: '1px solid var(--border-subtle)',
              borderRadius: '0px',
              padding: isCollapsed ? '0.75rem 0.35rem' : '1rem',
              textAlign: isCollapsed ? 'center' : 'left',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: isCollapsed ? 'center' : 'space-between',
                alignItems: 'center',
                marginBottom: '0.4rem',
                fontSize: '0.75rem',
              }}
            >
              {!isCollapsed && <span style={{ color: 'var(--text-secondary)', fontWeight: '500' }}>학습 진척도</span>}
              <span style={{ color: '#1a1a1a', fontWeight: '700', fontSize: isCollapsed ? '0.75rem' : '0.75rem' }}>{progressPercent}%</span>
            </div>

            <div
              style={{
                height: '4px',
                width: '100%',
                backgroundColor: '#eaeaea',
                borderRadius: '0px',
                overflow: 'hidden',
                marginBottom: isCollapsed ? '0' : '0.5rem',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${progressPercent}%`,
                  background: '#1a1a1a',
                  borderRadius: '0px',
                  transition: 'width 0.5s ease-out',
                }}
              ></div>
            </div>

            {!isCollapsed && (
              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block' }}>
                총 {totalCount}개 중 {solvedCount}개 완료
              </span>
            )}
          </div>

          {!isCollapsed && (
            <button type="button" className="sidebar-legal-link" onClick={() => onViewChange('legal')}>
              이용약관 · 개인정보 처리방침
            </button>
          )}
        </div>
      </div>

      {/* === MOBILE BOTTOM TAB BAR (visible only on mobile via CSS) === */}
      <div className="sidebar-mobile">
        <nav
          style={{
            display: 'flex',
            justifyContent: 'space-around',
            alignItems: 'center',
            padding: '0.6rem 0',
            paddingBottom: 'env(safe-area-inset-bottom, 0.6rem)',
          }}
        >
          {/* 고객센터/업데이트 live in the 더보기 panel instead of the primary
              row -- with icon/text sizes bumped up, a 5th+ destination here
              made every label wrap to two lines. */}
          {menuItems.filter((item) => item.id !== 'board' && item.id !== 'changelog' && item.id !== 'install' && item.id !== 'contest' && item.id !== 'music' && item.id !== 'mystery').map((item) => {
            const IconComponent = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onViewChange(item.id);
                  setMobileMenuOpen(false);
                }}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.3rem',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.35rem 0.6rem',
                  color: isActive ? '#1a1a1a' : 'var(--text-muted)',
                  transition: 'color 0.2s ease',
                }}
              >
                <IconComponent size={25} />
                <span style={{ fontSize: '0.7rem', fontWeight: isActive ? '700' : '500', letterSpacing: '0.02em' }}>
                  {item.name}
                </span>
              </button>
            );
          })}
          {/* Hamburger for extra info */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.3rem',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: '0.35rem 0.6rem',
              color: mobileMenuOpen ? '#1a1a1a' : 'var(--text-muted)',
            }}
          >
            <span style={{ position: 'relative', display: 'inline-flex' }}>
              {mobileMenuOpen ? <X size={25} /> : <Menu size={25} />}
              <NotificationBadge count={pendingBoardCount} />
            </span>
            <span style={{ fontSize: '0.7rem', fontWeight: '500' }}>더보기</span>
          </button>
        </nav>

        {/* Expandable Progress Panel */}
        {mobileMenuOpen && (
          <div
            style={{
              padding: '1rem',
              borderTop: '1px solid var(--border-subtle)',
              background: '#fafafa',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            {/* Account + logout. The desktop sidebar's account card is
                display:none below 768px, so without this block a student on a
                phone or a lab tablet had no way to log out at all -- the one
                thing a shared machine most needs. */}
            {user ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  border: '1px solid var(--border-subtle)',
                  padding: '0.6rem 0.75rem',
                  background: '#ffffff',
                }}
              >
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    minWidth: 0,
                    fontSize: '0.8rem',
                    fontWeight: '700',
                    color: '#1a1a1a',
                  }}
                >
                  <UserCheck size={16} color="#0969da" style={{ flexShrink: 0 }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {profile?.display_name || user.email?.split('@')[0]}
                  </span>
                </span>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    signOut();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    background: 'transparent',
                    border: '1px solid #cf222e',
                    color: '#cf222e',
                    fontSize: '0.78rem',
                    fontWeight: '700',
                    padding: '0.4rem 0.6rem',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <LogOut size={14} /> 로그아웃
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal('login');
                  }}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.4rem',
                    background: '#ffffff',
                    border: '1px solid #1a1a1a',
                    padding: '0.6rem 0.75rem',
                    fontSize: '0.8rem',
                    fontWeight: '700',
                    color: '#1a1a1a',
                    cursor: 'pointer',
                  }}
                >
                  <LogIn size={16} />
                  로그인
                </button>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal('signup');
                  }}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.4rem',
                    background: '#1a1a1a',
                    border: '1px solid #1a1a1a',
                    padding: '0.6rem 0.75rem',
                    fontSize: '0.8rem',
                    fontWeight: '700',
                    color: '#ffffff',
                    cursor: 'pointer',
                  }}
                >
                  <UserPlus size={16} />
                  회원가입
                </button>
              </div>
            )}
            {contestMenu && (
              <button
                onClick={() => {
                  onViewChange('contest');
                  setMobileMenuOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: currentView === 'contest' ? '#1a1a1a' : 'transparent',
                  border: '1px solid var(--border-subtle)',
                  padding: '0.6rem 0.75rem',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  color: currentView === 'contest' ? '#ffffff' : '#1a1a1a',
                  cursor: 'pointer',
                }}
              >
                <ClipboardList size={16} />
                {contestMenu.name}
              </button>
            )}
            <button
              onClick={() => {
                onViewChange('board');
                setMobileMenuOpen(false);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: currentView === 'board' ? '#1a1a1a' : 'transparent',
                border: '1px solid var(--border-subtle)',
                padding: '0.6rem 0.75rem',
                fontSize: '0.8rem',
                fontWeight: '600',
                color: currentView === 'board' ? '#ffffff' : '#1a1a1a',
                cursor: 'pointer',
              }}
            >
              <span style={{ position: 'relative', display: 'inline-flex' }}>
                <MessageCircle size={16} />
                <NotificationBadge count={pendingBoardCount} />
              </span>
              고객센터
            </button>
            <button
              onClick={() => {
                onViewChange('music');
                setMobileMenuOpen(false);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: currentView === 'music' ? '#1a1a1a' : 'transparent',
                border: '1px solid var(--border-subtle)',
                padding: '0.6rem 0.75rem',
                fontSize: '0.8rem',
                fontWeight: '600',
                color: currentView === 'music' ? '#ffffff' : '#1a1a1a',
                cursor: 'pointer',
              }}
            >
              <Music size={16} />
              코드 음악
            </button>
            <button
              onClick={() => {
                onViewChange('mystery');
                setMobileMenuOpen(false);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: currentView === 'mystery' ? '#1a1a1a' : 'transparent',
                border: '1px solid var(--border-subtle)',
                padding: '0.6rem 0.75rem',
                fontSize: '0.8rem',
                fontWeight: '600',
                color: currentView === 'mystery' ? '#ffffff' : '#1a1a1a',
                cursor: 'pointer',
              }}
            >
              <Fingerprint size={16} />
              SQL 추리 게임
            </button>
            <button
              onClick={() => {
                onViewChange('changelog');
                setMobileMenuOpen(false);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: currentView === 'changelog' ? '#1a1a1a' : 'transparent',
                border: '1px solid var(--border-subtle)',
                padding: '0.6rem 0.75rem',
                fontSize: '0.8rem',
                fontWeight: '600',
                color: currentView === 'changelog' ? '#ffffff' : '#1a1a1a',
                cursor: 'pointer',
              }}
            >
              <Megaphone size={16} />
              업데이트
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                openInstallGuide();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: 'transparent',
                border: '1px solid var(--border-subtle)',
                padding: '0.6rem 0.75rem',
                fontSize: '0.8rem',
                fontWeight: '600',
                color: '#1a1a1a',
                cursor: 'pointer',
              }}
            >
              <Smartphone size={16} />
              앱 설치 방법
            </button>
            <button
              onClick={toggleDark}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: 'transparent',
                border: '1px solid var(--border-subtle)',
                padding: '0.6rem 0.75rem',
                fontSize: '0.8rem',
                fontWeight: '600',
                color: '#1a1a1a',
                cursor: 'pointer',
              }}
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
              {isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
            </button>
            <button
              type="button"
              className="sidebar-legal-link"
              onClick={() => {
                onViewChange('legal');
                setMobileMenuOpen(false);
              }}
            >
              이용약관 · 개인정보 처리방침
            </button>
            {streak > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
                <span>🔥</span>
                <span style={{ fontWeight: '700', color: '#1a1a1a' }}>{streak}일 연속 달성 중!</span>
              </div>
            )}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.35rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>학습 진척도</span>
                <span style={{ fontWeight: '700' }}>{progressPercent}%</span>
              </div>
              <div style={{ height: '4px', background: '#eaeaea', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${progressPercent}%`, background: '#1a1a1a', transition: 'width 0.5s' }}></div>
              </div>
              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                총 {totalCount}개 중 {solvedCount}개 완료
              </span>
            </div>
          </div>
        )}
      </div>

      <ProfileEditModal
        isOpen={profileEditModalOpen}
        onClose={() => setProfileEditModalOpen(false)}
      />

      <AvatarInspectModal
        target={
          avatarModalOpen && user
            ? {
                userId: user.id,
                displayName: profile?.display_name || user.email?.split('@')[0] || '러너',
                equipped: selfEquipped,
                xp,
                solvedCount,
                streak,
                titleId: profile?.title_id,
                nameColor: profile?.name_color,
                isSelf: true,
              }
            : null
        }
        onClose={() => setAvatarModalOpen(false)}
      />
    </aside>
  );
}
