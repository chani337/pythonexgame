import { describe, expect, it } from 'vitest';
import { authErrorKo } from '../src/utils/authErrors';

describe('로그인·회원가입 오류 문구', () => {
  it('자주 나오는 Supabase 오류를 한국어로', () => {
    expect(authErrorKo('Invalid login credentials')).toBe('이메일 또는 비밀번호가 올바르지 않습니다.');
    expect(authErrorKo('Email not confirmed')).toMatch(/인증/);
    expect(authErrorKo('Password should be at least 6 characters.')).toBe('비밀번호는 6자 이상이어야 해요.');
    expect(authErrorKo('email rate limit exceeded')).toMatch(/잠시 후/);
    expect(authErrorKo('Error sending confirmation email')).toMatch(/인증 메일/);
    expect(authErrorKo('Unable to validate email address: invalid format')).toMatch(/이메일 주소/);
    expect(authErrorKo('User already registered')).toMatch(/이미 가입/);
  });
  it('모르는 오류는 그대로, 빈 값은 기본 문구', () => {
    expect(authErrorKo('Something odd')).toBe('Something odd');
    expect(authErrorKo(undefined)).toBe('오류가 발생했습니다.');
  });
});
