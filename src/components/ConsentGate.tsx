import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { CONTACT_EMAIL } from '../data/legal';
import { LegalModal } from './LegalDoc';
import ConsentChecks from './ConsentChecks';

// Shown over everything while the signed-in account has no record of agreeing
// to the current terms: a first Google sign-in from the login tab (Supabase
// creates the account before anything can be asked), an account from before
// the terms existed, or a later revision of them.
export default function ConsentGate() {
  const { needsConsent, acceptTerms, signOut } = useAuth();
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [legalOpen, setLegalOpen] = useState<'terms' | 'privacy' | null>(null);

  if (!needsConsent) return null;

  const accept = async () => {
    setBusy(true);
    setError(null);
    const res = await acceptTerms();
    setBusy(false);
    if (res.error) setError(res.error);
  };

  return (
    <div className="consent-gate-backdrop">
      <div className="consent-gate" role="dialog" aria-modal="true" aria-label="약관 동의">
        <div className="consent-gate-icon">
          <ShieldCheck size={22} />
        </div>
        <h2>시작하기 전에 확인해 주세요</h2>
        <p>
          PyQuests를 계속 쓰려면 이용약관과 개인정보 처리방침에 동의하고, 만 14세 이상인지 확인해 주세요.
        </p>
        <ConsentChecks onChange={setAgreed} onOpen={setLegalOpen} />
        {error && <p className="consent-gate-error">{error}</p>}
        <button type="button" className="btn-primary consent-gate-ok" disabled={!agreed || busy} onClick={accept}>
          {busy ? '저장하는 중…' : '동의하고 시작하기'}
        </button>
        <button type="button" className="consent-gate-decline" onClick={() => void signOut()}>
          동의하지 않고 로그아웃
        </button>
        <p className="consent-gate-foot">
          만 14세 미만이거나 가입을 원하지 않으면 로그아웃한 뒤 고객센터나 {CONTACT_EMAIL}로 계정 삭제를 요청해 주세요.
        </p>
      </div>
      {legalOpen && <LegalModal id={legalOpen} onClose={() => setLegalOpen(null)} />}
    </div>
  );
}
