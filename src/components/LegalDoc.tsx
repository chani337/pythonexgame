import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { LEGAL_DOCS, LEGAL_VERSION } from '../data/legal';
import type { LegalDoc as LegalDocData } from '../data/legal';

function DocBody({ doc }: { doc: LegalDocData }) {
  return (
    <article className="legal-doc">
      {doc.sections.map((section) => (
        <section key={section.title}>
          <h3>{section.title}</h3>
          {(() => {
            // Consecutive "- " lines form one list.
            const out: React.ReactNode[] = [];
            let list: string[] = [];
            const flush = () => {
              if (list.length) out.push(<ul key={`ul${out.length}`}>{list.map((l) => <li key={l}>{l}</li>)}</ul>);
              list = [];
            };
            for (const line of section.body) {
              if (line.startsWith('- ')) list.push(line.slice(2));
              else {
                flush();
                out.push(<p key={`p${out.length}`}>{line}</p>);
              }
            }
            flush();
            return out;
          })()}
        </section>
      ))}
    </article>
  );
}

/** The /legal page: both documents, one at a time. */
export function LegalPage({ initial = 'terms' }: { initial?: LegalDocData['id'] }) {
  const [active, setActive] = useState<LegalDocData['id']>(initial);
  const doc = LEGAL_DOCS.find((d) => d.id === active)!;
  return (
    <div className="legal-page">
      <h2>{doc.title}</h2>
      <p className="legal-meta">시행일 {LEGAL_VERSION}</p>
      <div className="legal-tabs" role="tablist">
        {LEGAL_DOCS.map((d) => (
          <button key={d.id} role="tab" aria-selected={d.id === active} className={d.id === active ? 'active' : ''} onClick={() => setActive(d.id)}>
            {d.title}
          </button>
        ))}
      </div>
      <DocBody doc={doc} />
    </div>
  );
}

/** A document over the sign-up form, closed with the button, Esc or the backdrop. */
export function LegalModal({ id, onClose }: { id: LegalDocData['id']; onClose: () => void }) {
  const doc = LEGAL_DOCS.find((d) => d.id === id)!;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="legal-modal-backdrop" onClick={onClose}>
      <div className="legal-modal" role="dialog" aria-modal="true" aria-label={doc.title} onClick={(e) => e.stopPropagation()}>
        <div className="legal-modal-head">
          <strong>{doc.title}</strong>
          <button type="button" onClick={onClose} aria-label="닫기">
            <X size={18} />
          </button>
        </div>
        <div className="legal-modal-body">
          <p className="legal-meta">시행일 {LEGAL_VERSION}</p>
          <DocBody doc={doc} />
        </div>
        <button type="button" className="btn-primary legal-modal-ok" onClick={onClose}>
          확인
        </button>
      </div>
    </div>
  );
}
