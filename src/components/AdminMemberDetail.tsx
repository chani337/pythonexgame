import { useEffect, useState } from 'react';
import { fetchAdminUsers, formatKstDateTime, providerLabel } from '../lib/adminUsers';
import type { AdminUser } from '../lib/adminUsers';

// Account details only an admin can read: sign-in email, sign-up date and
// server-side solve totals. Pass `member` when it's already loaded (the
// dashboard list); otherwise it's looked up by `userId`.
export default function AdminMemberDetail({ userId, member }: { userId?: string; member?: AdminUser }) {
  const [found, setFound] = useState<AdminUser | null | undefined>(member);

  useEffect(() => {
    if (member) {
      setFound(member);
      return;
    }
    if (!userId) {
      setFound(null);
      return;
    }
    let cancelled = false;
    setFound(undefined);
    fetchAdminUsers().then((list) => {
      if (!cancelled) setFound(list?.find((u) => u.id === userId) ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [userId, member]);

  const rows: [string, string][] = found
    ? [
        ['로그인 계정', `${found.email ?? '-'} (${providerLabel(found.providers)})`],
        ['가입일', formatKstDateTime(found.created_at)],
        ['마지막 로그인', formatKstDateTime(found.last_sign_in_at)],
        ['총 해결 문제', `${found.solved_count.toLocaleString()}개`],
        ['총 XP', `${found.xp.toLocaleString()} XP`],
      ]
    : [];

  return (
    <div style={{ padding: '0.65rem 0.75rem', background: '#fffcf0', border: '1px solid #a66908' }}>
      <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#a66908', marginBottom: '0.4rem' }}>👑 관리자 전용 회원 정보</div>
      {found === undefined ? (
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>불러오는 중…</span>
      ) : found === null ? (
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          회원 정보를 찾을 수 없어요 (게스트이거나 migration 009 적용 전).
        </span>
      ) : (
        <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '0.2rem 0.75rem', fontSize: '0.75rem' }}>
          {rows.map(([label, value]) => (
            <div key={label} style={{ display: 'contents' }}>
              <dt style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>{label}</dt>
              <dd style={{ margin: 0, color: '#1a1a1a', wordBreak: 'break-all' }}>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
