import { useEffect, useMemo, useState } from 'react';
import { fetchAdminUsers, formatKstDate } from '../lib/adminUsers';
import type { AdminUser } from '../lib/adminUsers';
import AdminMemberDetail from './AdminMemberDetail';

const PAGE_SIZE = 20;

// Every member, newest sign-up first. Click a row to see the account
// details; search matches nickname or email.
export default function AdminMemberList() {
  const [members, setMembers] = useState<AdminUser[] | null | undefined>(undefined);
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE_SIZE);

  useEffect(() => {
    let cancelled = false;
    fetchAdminUsers(true).then((list) => {
      if (!cancelled) setMembers(list);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    if (!members) return [];
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) => (m.display_name ?? '').toLowerCase().includes(q) || (m.email ?? '').toLowerCase().includes(q),
    );
  }, [members, query]);

  return (
    <div className="glass-card" style={{ padding: '1.25rem 1.5rem', borderRadius: '0px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
        <h4 style={{ fontSize: '0.85rem', fontWeight: '700', color: '#1a1a1a', margin: 0 }}>
          회원 목록 {members ? <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>({filtered.length}명)</span> : null}
        </h4>
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(PAGE_SIZE);
          }}
          placeholder="닉네임 또는 이메일 검색"
          aria-label="회원 검색"
          style={{ flex: '1 1 180px', maxWidth: '260px', padding: '0.4rem 0.6rem', fontSize: '0.78rem', border: '1px solid var(--border-subtle)', borderRadius: 0 }}
        />
      </div>

      {members === undefined ? (
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>불러오는 중…</span>
      ) : members === null ? (
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>회원 목록을 불러올 수 없어요 (migration 009 적용 전이면 정상).</span>
      ) : filtered.length === 0 ? (
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>검색 결과가 없어요.</span>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          {filtered.slice(0, shown).map((m) => {
            const isOpen = openId === m.id;
            return (
              <div key={m.id}>
                <button
                  onClick={() => setOpenId(isOpen ? null : m.id)}
                  aria-expanded={isOpen}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.5rem 0.65rem',
                    background: isOpen ? '#f4f4f6' : '#ffffff',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 0,
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontSize: '0.78rem',
                  }}
                >
                  <span style={{ fontWeight: 700, color: '#1a1a1a', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {m.display_name || '(닉네임 없음)'}
                    {m.hidden && <span style={{ marginLeft: '0.4rem', fontSize: '0.65rem', color: 'var(--text-muted)' }}>숨김</span>}
                  </span>
                  <span style={{ color: 'var(--text-secondary)', flexShrink: 0 }}>✅ {m.solved_count}</span>
                  <span style={{ color: 'var(--text-muted)', flexShrink: 0, fontSize: '0.7rem' }}>{formatKstDate(m.created_at)}</span>
                </button>
                {isOpen && (
                  <div style={{ marginTop: '0.35rem' }}>
                    <AdminMemberDetail member={m} />
                  </div>
                )}
              </div>
            );
          })}
          {filtered.length > shown && (
            <button
              onClick={() => setShown((n) => n + PAGE_SIZE)}
              style={{ marginTop: '0.25rem', padding: '0.45rem', fontSize: '0.75rem', fontWeight: 700, background: '#ffffff', border: '1px solid #1a1a1a', borderRadius: 0, cursor: 'pointer' }}
            >
              더 보기 ({filtered.length - shown}명 남음)
            </button>
          )}
        </div>
      )}
    </div>
  );
}
