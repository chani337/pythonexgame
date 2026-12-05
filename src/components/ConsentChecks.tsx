import { useEffect, useState } from 'react';

interface ConsentChecksProps {
  /** Called with true once all three are checked, false otherwise. */
  onChange: (allAgreed: boolean) => void;
  onOpen: (doc: 'terms' | 'privacy') => void;
  /** Bump to clear the boxes (e.g. when the sign-up modal reopens). */
  resetKey?: unknown;
}

// The three required agreements, shared by the sign-up form and ConsentGate.
export default function ConsentChecks({ onChange, onOpen, resetKey }: ConsentChecksProps) {
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [age, setAge] = useState(false);
  const all = terms && privacy && age;

  useEffect(() => {
    setTerms(false);
    setPrivacy(false);
    setAge(false);
  }, [resetKey]);

  useEffect(() => {
    onChange(all);
  }, [all, onChange]);

  const setAll = (v: boolean) => {
    setTerms(v);
    setPrivacy(v);
    setAge(v);
  };

  return (
    <div className={`consent-checks${all ? ' done' : ''}`}>
      <label className="consent-checks-all">
        <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />
        <span>아래 내용에 모두 동의해요</span>
      </label>
      <label>
        <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
        <span>
          <em>(필수)</em> 이용약관 동의
        </span>
        <button type="button" onClick={() => onOpen('terms')}>
          보기
        </button>
      </label>
      <label>
        <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
        <span>
          <em>(필수)</em> 개인정보 수집·이용 동의
        </span>
        <button type="button" onClick={() => onOpen('privacy')}>
          보기
        </button>
      </label>
      <label>
        <input type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} />
        <span>
          <em>(필수)</em> 만 14세 이상이에요
        </span>
      </label>
    </div>
  );
}
