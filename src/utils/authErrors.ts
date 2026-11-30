// Supabase Auth answers in English. These are the messages students actually
// hit on the email/password form, in Korean; anything else passes through.
const RULES: [RegExp, string | ((m: RegExpMatchArray) => string)][] = [
  [/invalid login credentials/i, '이메일 또는 비밀번호가 올바르지 않습니다.'],
  [/email not confirmed/i, '아직 이메일 인증이 안 됐어요. 가입할 때 받은 메일(스팸함도 확인)의 인증 링크를 눌러 주세요.'],
  [/user already registered|already been registered/i, '이미 가입된 이메일이에요. 로그인해 주세요.'],
  [/password should be at least (\d+)/i, (m) => `비밀번호는 ${m[1]}자 이상이어야 해요.`],
  [/password.*(weak|pwned|leaked)/i, '너무 쉬운 비밀번호예요. 다른 비밀번호를 써 주세요.'],
  [/rate limit|too many requests|security purposes/i, '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.'],
  [/error sending (confirmation|recovery|magic link)? ?e?mail/i, '인증 메일을 보내지 못했어요. 잠시 후 다시 시도하거나 구글로 로그인해 주세요.'],
  [/unable to validate email|invalid format|email address .* is invalid|invalid email/i, '이메일 주소 형식을 확인해 주세요.'],
  [/signups? not allowed|signup is disabled/i, '지금은 이메일 회원가입이 닫혀 있어요. 구글로 로그인해 주세요.'],
  [/failed to fetch|network/i, '인터넷 연결을 확인해 주세요.'],
];

export function authErrorKo(message: string | undefined | null): string {
  const text = message ?? '';
  for (const [re, ko] of RULES) {
    const m = text.match(re);
    if (m) return typeof ko === 'string' ? ko : ko(m);
  }
  return text || '오류가 발생했습니다.';
}
