import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { nameStyle, titleById } from '../utils/cosmetics';
import { levelFor, tierFor } from '../utils/levels';
import {
  DEFAULT_EQUIPPED,
  ITEM_BY_ID,
  readStoredWardrobe,
  sanitizePublicEquipped,
  WARDROBE_CHANGED_EVENT,
  WARDROBE_SLOTS,
} from '../utils/petWardrobe';
import type { EquippedWardrobe } from '../utils/petWardrobe';
import { AvatarItemThumb, ChibiPaperDoll } from './AvatarRig';
import AdminMemberDetail from './AdminMemberDetail';

/**
 * Live hook returning the signed-in (or guest) user's currently equipped outfit,
 * updating immediately whenever items are changed in CodePet.
 */
export function useSelfEquipped(): EquippedWardrobe {
  const { user, profile } = useAuth();
  // This browser's copy, never profile.avatar_equipped: the local copy is
  // written first and merged with the server's on load, so it is always the
  // newest, while a profile re-read can briefly carry the previous outfit.
  const [equipped, setEquipped] = useState<EquippedWardrobe>(() => readStoredWardrobe(user?.id).equipped);

  useEffect(() => {
    setEquipped(readStoredWardrobe(user?.id).equipped);
  }, [user?.id, profile?.avatar_equipped]);

  useEffect(() => {
    const onWardrobeChange = () => {
      setEquipped(readStoredWardrobe(user?.id).equipped);
    };
    window.addEventListener(WARDROBE_CHANGED_EVENT, onWardrobeChange);
    return () => window.removeEventListener(WARDROBE_CHANGED_EVENT, onWardrobeChange);
  }, [user?.id]);

  return equipped;
}

interface MiniAvatarBadgeProps {
  equipped?: EquippedWardrobe | null;
  size?: number;
  onClick?: (e: React.MouseEvent) => void;
  title?: string;
  highlight?: boolean;
}

/**
 * Framed upper-body chibi portrait for Leaderboard rows, Sidebar profile, and Board posts.
 */
export function MiniAvatarBadge({
  equipped,
  size = 40,
  onClick,
  title = '캐릭터 코디 보기',
  highlight = false,
}: MiniAvatarBadgeProps) {
  const safeEquipped = equipped ? sanitizePublicEquipped(equipped) : DEFAULT_EQUIPPED;
  const bgItem = ITEM_BY_ID.get(safeEquipped.bg);

  const inner = (
    <span
      className="avatar-mini-badge"
      style={{
        position: 'relative',
        display: 'inline-block',
        width: `${size}px`,
        height: `${size}px`,
        flexShrink: 0,
        overflow: 'hidden',
        background: bgItem?.bgStyle ?? '#fcfbf7',
        border: highlight ? '1.5px solid #1a1a1a' : '1px solid var(--border-subtle)',
        verticalAlign: 'middle',
      }}
    >
      <span
        style={{
          position: 'absolute',
          left: '-22%',
          top: '-6%',
          width: '144%',
          height: '166%',
          pointerEvents: 'none',
        }}
      >
        <ChibiPaperDoll equipped={safeEquipped} />
      </span>
    </span>
  );

  if (!onClick) return inner;

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      style={{
        padding: 0,
        margin: 0,
        border: 'none',
        background: 'transparent',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {inner}
    </button>
  );
}

export interface AvatarInspectTarget {
  // Account id, for the admin-only member details. Absent for guests.
  userId?: string;
  displayName: string;
  equipped?: EquippedWardrobe | null;
  xp?: number;
  tierXp?: number;
  solvedCount?: number;
  streak?: number;
  titleId?: string | null;
  nameColor?: string | null;
  rank?: number;
  isSelf?: boolean;
}

/**
 * MapleStory-style Character Info & Equipped Wardrobe Showcase Modal.
 */
export function AvatarInspectModal({
  target,
  onClose,
}: {
  target: AvatarInspectTarget | null;
  onClose: () => void;
}) {
  const { profile } = useAuth();
  const isAdmin = profile?.is_admin === true;
  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  if (!target) return null;

  const safeEquipped = target.equipped
    ? sanitizePublicEquipped(target.equipped)
    : DEFAULT_EQUIPPED;
  const bgItem = ITEM_BY_ID.get(safeEquipped.bg);
  const totalTierXp = target.tierXp ?? target.xp ?? 0;
  const tier = tierFor(totalTierXp);
  const level = levelFor(totalTierXp);
  const titleObj = titleById(target.titleId);

  const visibleSlots = WARDROBE_SLOTS.filter(({ slot }) => {
    const id = safeEquipped[slot];
    return Boolean(id && !id.endsWith('_none'));
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${target.displayName} 캐릭터 코디 정보`}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.48)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '1rem',
      }}
    >
      <div
        className="glass-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '580px',
          background: '#ffffff',
          border: '2px solid #1a1a1a',
          borderTop: '5px solid #1a1a1a',
          borderRadius: 0,
          padding: '1.35rem 1.5rem',
          boxShadow: '0 20px 44px rgba(0, 0, 0, 0.22)',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            paddingBottom: '0.85rem',
            marginBottom: '1.1rem',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            {typeof target.rank === 'number' && (
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.76rem',
                  fontWeight: 800,
                  padding: '0.15rem 0.45rem',
                  background: '#1a1a1a',
                  color: '#ffffff',
                }}
              >
                #{target.rank}
              </span>
            )}
            <span title={`${tier.name} 등급`} style={{ fontSize: '1.05rem' }}>
              {tier.icon}
            </span>
            {titleObj && (
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  color: '#57606a',
                  background: '#f4f4f6',
                  border: '1px solid var(--border-subtle)',
                  padding: '0.12rem 0.4rem',
                }}
              >
                {titleObj.icon} {titleObj.name}
              </span>
            )}
            <strong style={{ fontSize: '1.05rem', fontWeight: 800, ...nameStyle(target.nameColor) }}>
              {target.displayName}
            </strong>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.74rem',
                fontWeight: 800,
                color: '#0969da',
                background: '#eef6ff',
                padding: '0.12rem 0.42rem',
              }}
            >
              Lv.{level}
            </span>
            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                color: '#57606a',
                background: '#f8f9fa',
                border: '1px solid var(--border-subtle)',
                padding: '0.1rem 0.38rem',
              }}
            >
              {safeEquipped.base === 'base_male' ? '🧑 남성' : '👩 여성'}
            </span>
            {target.isSelf && (
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1a7f37' }}>(내 캐릭터)</span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            style={{
              background: 'transparent',
              border: '1px solid var(--border-subtle)',
              width: '30px',
              height: '30px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#1a1a1a',
              flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Body: Left Full-Body Stage + Right Stats & Equipped Items */}
        <div
          style={{
            display: 'flex',
            gap: '1.25rem',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
          }}
        >
          <div
            className="avatar-stage-box"
            style={{
              width: '192px',
              height: '216px',
              background: bgItem?.bgStyle ?? '#fcfbf7',
              cursor: 'default',
              margin: '0 auto',
              flexShrink: 0,
            }}
          >
            <div className="avatar-stage-visual">
              <div className="avatar-layers">
                <ChibiPaperDoll equipped={safeEquipped} />
              </div>
            </div>
          </div>

          <div style={{ flex: 1, minWidth: '250px', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {/* Stats Strip */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: '0.45rem',
              }}
            >
              <div style={{ padding: '0.45rem 0.55rem', background: '#f8f9fa', border: '1px solid var(--border-subtle)' }}>
                <span style={{ display: 'block', fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                  연속 학습
                </span>
                <strong style={{ fontSize: '0.82rem', color: '#a66908' }}>🔥 {target.streak ?? 0}일</strong>
              </div>
              <div style={{ padding: '0.45rem 0.55rem', background: '#f8f9fa', border: '1px solid var(--border-subtle)' }}>
                <span style={{ display: 'block', fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                  해결 문제
                </span>
                <strong style={{ fontSize: '0.82rem', color: '#1a1a1a' }}>✅ {target.solvedCount ?? 0}개</strong>
              </div>
              <div style={{ padding: '0.45rem 0.55rem', background: '#f8f9fa', border: '1px solid var(--border-subtle)' }}>
                <span style={{ display: 'block', fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                  누적 XP
                </span>
                <strong style={{ fontSize: '0.82rem', color: '#1a1a1a' }}>
                  {totalTierXp.toLocaleString()} XP
                </strong>
              </div>
            </div>

            {isAdmin && target.userId && <AdminMemberDetail userId={target.userId} />}

            {/* Equipped Items Grid */}
            <div>
              <div
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  color: '#1a1a1a',
                  marginBottom: '0.45rem',
                }}
              >
                👗 착용 중인 코디 ({visibleSlots.length}부위)
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: '0.4rem',
                  maxHeight: '172px',
                  overflowY: 'auto',
                }}
              >
                {visibleSlots.map(({ slot, label }) => {
                  const item = ITEM_BY_ID.get(safeEquipped[slot]);
                  if (!item) return null;
                  return (
                    <div
                      key={slot}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        padding: '0.32rem 0.45rem',
                        border: '1px solid var(--border-subtle)',
                        background: '#ffffff',
                        minWidth: 0,
                      }}
                    >
                      <span
                        className="avatar-item-thumb"
                        style={{
                          width: '32px',
                          height: '32px',
                          background: item.accent,
                          flexShrink: 0,
                        }}
                      >
                        <AvatarItemThumb item={item} />
                      </span>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <span
                          style={{
                            display: 'block',
                            fontSize: '0.62rem',
                            color: 'var(--text-muted)',
                            fontWeight: 700,
                            lineHeight: 1.1,
                          }}
                        >
                          {label}
                        </span>
                        <span
                          style={{
                            display: 'block',
                            fontSize: '0.73rem',
                            fontWeight: 700,
                            color: '#1a1a1a',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.name}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
