import { supabase } from './supabase';

// One member as the admin sees it (migration 009, admin_user_list()).
export interface AdminUser {
  id: string;
  display_name: string | null;
  email: string | null;
  providers: string[];
  created_at: string | null;
  last_sign_in_at: string | null;
  solved_count: number;
  xp: number;
  streak: number;
  hidden: boolean;
}

// Shared by the dashboard member list and every character info modal, so
// opening several profiles costs one request. Cleared on failure so the
// next open retries.
let cached: Promise<AdminUser[] | null> | null = null;

export function fetchAdminUsers(force = false): Promise<AdminUser[] | null> {
  if (!cached || force) {
    cached = Promise.resolve(supabase.rpc('admin_user_list')).then(({ data, error }) => {
      if (error) {
        cached = null;
        return null;
      }
      return (data as AdminUser[]) ?? [];
    });
  }
  return cached;
}

const PROVIDER_LABELS: Record<string, string> = {
  google: 'Google',
  email: '이메일',
  github: 'GitHub',
  kakao: '카카오',
};

export function providerLabel(providers: string[] | null | undefined): string {
  if (!providers || providers.length === 0) return '알 수 없음';
  return providers.map((p) => PROVIDER_LABELS[p] ?? p).join(' · ');
}

export function formatKstDateTime(iso: string | null | undefined): string {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatKstDate(iso: string | null | undefined): string {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' });
}
