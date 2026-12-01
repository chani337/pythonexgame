import { useEffect, useState } from 'react';
import { X, LogIn, UserPlus, Lock, Mail, User, AlertCircle, Database, MonitorSmartphone, ShieldCheck, ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { authErrorKo } from '../utils/authErrors';

export default function AuthModal() {
  const { authModalOpen, setAuthModalOpen, authModalMode, signIn, signUp, signInWithGoogle, isConfigured } = useAuth();
  const [isSignUp, setIsSignUp] = useState<boolean>(false);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [displayName, setDisplayName] = useState<string>('');
  const [privacyAgreed, setPrivacyAgreed] = useState<boolean>(false);
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  // Shared/public computer: keeps the session in sessionStorage so closing
  // the tab ends it. Default off -- the common case is a personal device, and
  // defaulting on would silently log everyone out whenever they close a tab.
  const [sharedComputer, setSharedComputer] = useState<boolean>(false);

  // Each time the modal opens, start on the form the caller asked for
  // (the mobile 로그인 / 회원가입 buttons open different ones).
  useEffect(() => {
    if (authModalOpen) {
      setIsSignUp(authModalMode === 'signup');
      setErrorMsg(null);
      setInfoMsg(null);
      setPrivacyAgreed(false);
      setShowPrivacyPolicy(false);
    }
  }, [authModalOpen, authModalMode]);

  if (!authModalOpen) return null;

  const handleClose = () => {
    setAuthModalOpen(false);
    setErrorMsg(null);
    setPrivacyAgreed(false);
    setShowPrivacyPolicy(false);
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (isSignUp && !privacyAgreed) {
      setErrorMsg('개인정보처리방침에 동의해 주세요.');
      return;
    }
    const res = await signInWithGoogle(sharedComputer);
    if (res.error) {
      setErrorMsg(authErrorKo(res.error.message));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);

    try {
      if (isSignUp) {
        if (!displayName.trim()) {
          setErrorMsg('닉네임을 입력해 주세요.');
          setLoading(false);
          return;
        }
        if (!privacyAgreed) {
          setErrorMsg('개인정보처리방침에 동의해 주세요.');
          setLoading(false);
          return;
        }
        const res = await signUp(email, password, displayName, sharedComputer);
        if (res.error) {
          setErrorMsg(authErrorKo(res.error.message));
        } else if (res.needsConfirm) {
          // Closing here used to look like a successful sign-up that then
          // didn't log in -- say what's actually needed.
          setInfoMsg(`${email} 로 인증 메일을 보냈어요. 메일(스팸함도 확인)의 링크를 누른 뒤 로그인해 주세요.`);
        } else {
          handleClose();
        }
      } else {
        const res = await signIn(email, password, sharedComputer);
        if (res.error) {
          setErrorMsg(authErrorKo(res.error.message));
        } else {
          handleClose();
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || '오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(0, 0, 0, 0.5)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div
        className="glass-card"
        style={{
          width: '100%',
          maxWidth: '420px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: '#ffffff',
          border: '1px solid #1a1a1a',
          padding: '2rem',
          position: 'relative',
          borderRadius: '0px',
          boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
        }}
      >
        {/* Close Button */}
        <button
          onClick={handleClose}
          style={{
            position: 'absolute',
            right: '1rem',
            top: '1rem',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--text-secondary)',
          }}
        >
          <X size={18} />
        </button>

        {/* Modal Title */}
        <div style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              background: '#f4f4f6',
              border: '1px solid #1a1a1a',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '0.75rem',
            }}
          >
            {isSignUp ? <UserPlus size={22} color="#1a1a1a" /> : <LogIn size={22} color="#1a1a1a" />}
          </div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: '700', color: '#1a1a1a' }}>
            {isSignUp ? 'PyQuests 계정 생성' : 'PyQuests 로그인'}
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            클라우드 계정 연동으로 언제 어디서나 학습 진도와 스트릭이 안전하게 보존됩니다.
          </p>
        </div>

        {!isConfigured && (
          <div
            style={{
              background: '#fff8e6',
              border: '1px solid #a66908',
              padding: '0.85rem',
              fontSize: '0.75rem',
              color: '#a66908',
              marginBottom: '1rem',
              lineHeight: '1.5',
            }}
          >
            <div style={{ fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.2rem' }}>
              <Database size={14} /> 클라우드 DB 연결 안내
            </div>
            온라인 클라우드 DB 서버에 실시간 동기화하시려면 프로젝트 <code>.env</code> 또는 Vercel 환경변수에 API 접속 정보를 입력해 주세요. (미입력 시 오프라인 저장소 모드로 작동합니다)
          </div>
        )}

        {errorMsg && (
          <div
            style={{
              background: '#fff5f5',
              border: '1px solid #cf222e',
              padding: '0.75rem',
              fontSize: '0.78rem',
              color: '#cf222e',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <AlertCircle size={14} />
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div
            role="status"
            style={{
              background: '#eef9f1',
              border: '1px solid #1a7f37',
              padding: '0.75rem',
              fontSize: '0.78rem',
              color: '#1a7f37',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              lineHeight: 1.5,
            }}
          >
            <Mail size={14} style={{ flexShrink: 0 }} />
            {infoMsg}
          </div>
        )}

        {/* Sign-up Step 1: Privacy policy consent (shown at top so Google & email sign-ups both see it immediately) */}
        {isSignUp && (
          <div
            style={{
              border: `1.5px solid ${privacyAgreed ? '#1a7f37' : '#1a1a1a'}`,
              background: privacyAgreed ? '#eef9f1' : '#fafafa',
              padding: '0.85rem',
              marginBottom: '1rem',
              transition: 'background 0.15s, border-color 0.15s',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.8rem',
                  fontWeight: '700',
                  color: '#1a1a1a',
                  cursor: 'pointer',
                  userSelect: 'none',
                }}
              >
                <input
                  type="checkbox"
                  checked={privacyAgreed}
                  onChange={(e) => {
                    setPrivacyAgreed(e.target.checked);
                    if (e.target.checked && errorMsg === '개인정보처리방침에 동의해 주세요.') {
                      setErrorMsg(null);
                    }
                  }}
                  style={{ width: '16px', height: '16px', accentColor: '#1a7f37', cursor: 'pointer', flexShrink: 0 }}
                />
                <span>
                  <span style={{ color: privacyAgreed ? '#1a7f37' : '#cf222e', marginRight: '0.25rem' }}>
                    {privacyAgreed ? '✓' : '(필수)'}
                  </span>
                  개인정보처리방침에 동의합니다
                </span>
              </label>

              <button
                type="button"
                onClick={() => setShowPrivacyPolicy((prev) => !prev)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: '0.15rem 0.25rem',
                  fontSize: '0.72rem',
                  fontWeight: '600',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem',
                  textDecoration: 'underline',
                  flexShrink: 0,
                }}
              >
                {showPrivacyPolicy ? '접기' : '내용 보기'}
                {showPrivacyPolicy ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            </div>

            {showPrivacyPolicy && (
              <div
                style={{
                  marginTop: '0.65rem',
                  padding: '0.7rem',
                  background: '#ffffff',
                  border: '1px solid #d0d7de',
                  maxHeight: '170px',
                  overflowY: 'auto',
                  fontSize: '0.72rem',
                  color: 'var(--text-secondary)',
                  lineHeight: '1.6',
                }}
              >
                <div
                  style={{
                    fontWeight: '700',
                    color: '#1a1a1a',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    marginBottom: '0.45rem',
                  }}
                >
                  <ShieldCheck size={13} /> PyQuests 개인정보처리방침
                </div>
                <p style={{ marginBottom: '0.45rem' }}>
                  <strong>1. 수집하는 개인정보 항목</strong>
                  <br />
                  이메일 주소, 닉네임, (이메일 가입 시) 비밀번호(암호화 저장), 서비스 이용 기록(문제 풀이 기록, 학습 진도, 퀴즈 응답, 오답노트, 1:1 문의 내역)
                </p>
                <p style={{ marginBottom: '0.45rem' }}>
                  <strong>2. 수집 및 이용 목적</strong>
                  <br />
                  회원 식별 및 로그인 인증, 클라우드 학습 진도·스트릭 동기화, 리더보드 표시(닉네임·풀이 수·스트릭만 공개하며 이메일은 비공개), 고객센터 1:1 문의 응대
                </p>
                <p style={{ marginBottom: '0.45rem' }}>
                  <strong>3. 보유 및 이용 기간</strong>
                  <br />
                  회원 탈퇴 시 또는 수집·이용 목적 달성 시 지체 없이 파기합니다. 단, 관련 법령에 따라 보존이 필요한 경우 해당 기간 동안 보관합니다.
                </p>
                <p style={{ marginBottom: '0.45rem' }}>
                  <strong>4. 처리 위탁 및 안전성 확보</strong>
                  <br />
                  인증 및 데이터 저장을 위해 Supabase 클라우드 서비스를 이용하며, 행 수준 보안(RLS)을 적용하여 이메일 등 개인정보의 무단 접근을 방지합니다.
                </p>
                <p style={{ marginBottom: 0 }}>
                  <strong>5. 이용자의 권리 및 문의</strong>
                  <br />
                  이용자는 언제든지 닉네임 수정, 개인정보 열람·정정·삭제 및 회원 탈퇴를 요청할 수 있으며, 앱 내 1:1 문의 게시판을 통해 접수하실 수 있습니다.
                </p>
              </div>
            )}
          </div>
        )}

        {isSignUp && !privacyAgreed ? (
          <div
            style={{
              padding: '1.1rem 0.9rem',
              background: '#f8f9fa',
              border: '1px dashed #c8cdd4',
              textAlign: 'center',
              fontSize: '0.78rem',
              color: 'var(--text-secondary)',
              lineHeight: '1.55',
            }}
          >
            위 <strong>개인정보처리방침</strong>에 동의해 주시면
            <br />
            <strong>Google 계정</strong> 또는 <strong>이메일</strong>로 바로 회원가입할 수 있어요.
          </div>
        ) : (
          <>
            {/* Shared-computer option. Sits above the Google button on
                purpose: it applies to every sign-in path, and below the form
                it would be invisible to anyone who signs in with Google. */}
            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.5rem',
                cursor: 'pointer',
                background: sharedComputer ? '#fff8e6' : '#f4f4f6',
                border: `1px solid ${sharedComputer ? '#a66908' : 'var(--border-subtle)'}`,
                padding: '0.7rem 0.75rem',
                marginBottom: '1rem',
                transition: 'background 0.15s, border-color 0.15s',
              }}
            >
              <input
                type="checkbox"
                checked={sharedComputer}
                onChange={(e) => setSharedComputer(e.target.checked)}
                style={{ marginTop: '0.15rem', cursor: 'pointer', flexShrink: 0 }}
              />
              <span>
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.78rem',
                    fontWeight: '700',
                    color: '#1a1a1a',
                  }}
                >
                  <MonitorSmartphone size={13} />
                  공용 컴퓨터예요 (로그인 유지 안 함)
                </span>
                <span
                  style={{
                    display: 'block',
                    fontSize: '0.68rem',
                    color: 'var(--text-secondary)',
                    lineHeight: '1.45',
                    marginTop: '0.15rem',
                  }}
                >
                  학교 컴퓨터실처럼 여러 사람이 쓰는 PC 라면 체크해 주세요. 탭을 닫으면
                  로그인이 바로 풀리고, 새 탭에서는 다시 로그인해야 합니다.
                </span>
              </span>
            </label>

            {/* Google OAuth Login / Sign-up Button */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              style={{
                width: '100%',
                height: '42px',
                background: '#ffffff',
                border: '1px solid #1a1a1a',
                borderRadius: '0px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.6rem',
                fontSize: '0.82rem',
                fontWeight: '700',
                color: '#1a1a1a',
                cursor: 'pointer',
                marginBottom: '1rem',
                transition: 'background 0.2s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = '#f4f4f6')}
              onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              {isSignUp ? 'Google 계정으로 회원가입' : 'Google 계정으로 계속하기'}
            </button>

            <div style={{ display: 'flex', alignItems: 'center', margin: '1rem 0', gap: '0.75rem' }}>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-subtle)' }} />
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                {isSignUp ? '또는 이메일로 회원가입' : '또는 이메일로 계속'}
              </span>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-subtle)' }} />
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {isSignUp && (
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: '600', color: '#1a1a1a', display: 'block', marginBottom: '0.3rem' }}>
                    닉네임 (최대 5자)
                  </label>
                  <div style={{ position: 'relative' }}>
                    <User size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#8c959f' }} />
                    <input
                      type="text"
                      required
                      maxLength={5}
                      placeholder="사용하실 닉네임 입력 (최대 5자)..."
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="glass-input"
                      style={{ width: '100%', paddingLeft: '2.2rem', height: '38px', fontSize: '0.82rem' }}
                    />
                  </div>
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: '600', color: '#1a1a1a', display: 'block', marginBottom: '0.3rem' }}>
                  이메일 주소
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#8c959f' }} />
                  <input
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="glass-input"
                    style={{ width: '100%', paddingLeft: '2.2rem', height: '38px', fontSize: '0.82rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: '600', color: '#1a1a1a', display: 'block', marginBottom: '0.3rem' }}>
                  비밀번호
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#8c959f' }} />
                  <input
                    type="password"
                    required
                    placeholder="6자리 이상 비밀번호..."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="glass-input"
                    style={{ width: '100%', paddingLeft: '2.2rem', height: '38px', fontSize: '0.82rem' }}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary"
                disabled={loading}
                style={{
                  width: '100%',
                  height: '40px',
                  justifyContent: 'center',
                  marginTop: '0.5rem',
                  fontSize: '0.85rem',
                }}
              >
                {loading ? '처리 중...' : isSignUp ? '회원가입 완료' : '로그인하기'}
              </button>
            </form>
          </>
        )}

        {/* Toggle Mode */}
        <div style={{ marginTop: '1.25rem', textAlign: 'center', borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
          <button
            onClick={() => {
              setIsSignUp(!isSignUp);
              setErrorMsg(null);
              setInfoMsg(null);
              setPrivacyAgreed(false);
              setShowPrivacyPolicy(false);
            }}
            style={{
              background: 'transparent',
              border: 'none',
              fontSize: '0.78rem',
              color: '#1a1a1a',
              fontWeight: '700',
              cursor: 'pointer',
              textDecoration: 'underline',
            }}
          >
            {isSignUp ? '이미 계정이 있으신가요? 로그인하기' : '계정이 없으신가요? 새로 회원가입하기'}
          </button>
        </div>
      </div>
    </div>
  );
}
