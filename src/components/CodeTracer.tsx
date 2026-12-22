import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Footprints, Pause, Play, X } from 'lucide-react';
import type { CodeTrace } from '../lib/pythonTracer';
import { changedVars, describeStep, stoppedMessage } from '../utils/codeTrace';
import { explainError } from '../utils/explainError';
import './CodeTracer.css';

const AUTOPLAY_MS = 800;
// Matches INNER_FRAMES in pythonTracer: the frames after the left-out calls.
const INNER_FRAMES = 6;

export type TraceRunner = (code: string, call?: string) => Promise<CodeTrace>;

interface CodeTracerButtonProps {
  code: string;
  call?: string;
  expected?: string;
  traceCode: TraceRunner;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  label?: string;
}

/** Records a run of `code` and opens the step-by-step viewer. */
export default function CodeTracerButton({ code, call, expected, traceCode, disabled, className, style, label = '한 줄씩 보기' }: CodeTracerButtonProps) {
  const [trace, setTrace] = useState<CodeTrace | null>(null);
  const [recording, setRecording] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const start = async () => {
    setRecording(true);
    try {
      setTrace({ ...(await traceCode(code, call)), expected });
    } finally {
      setRecording(false);
    }
  };
  const close = useCallback(() => {
    setTrace(null);
    buttonRef.current?.focus();
  }, []);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={start}
        disabled={disabled || recording || !code.trim()}
        className={className}
        style={style}
        title="실행 과정을 한 줄씩 넘겨 보며 변수가 어떻게 바뀌는지 확인해요"
      >
        <Footprints size={14} />
        {recording ? '기록 중…' : label}
      </button>
      {/* In <body>: dark mode puts a filter on .editor-frame, which would
          otherwise become the containing block of a fixed overlay. */}
      {trace && createPortal(<TraceViewer trace={trace} onClose={close} />, document.body)}
    </>
  );
}

function TraceViewer({ trace, onClose }: { trace: CodeTrace; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const currentLineRef = useRef<HTMLDivElement>(null);
  const outputRef = useRef<HTMLPreElement>(null);

  const last = Math.max(0, trace.steps.length - 1);
  const step = trace.steps[index];
  const previous = trace.steps[index - 1];
  const atEnd = index === last;
  const isPlaying = playing && !atEnd;

  const go = useCallback((to: number) => {
    setPlaying(false);
    setIndex(Math.min(last, Math.max(0, to)));
  }, [last]);

  useEffect(() => dialogRef.current?.focus(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onClose();
      // The slider already moves itself with these keys.
      if (e.target instanceof HTMLInputElement) return;
      const to = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: last }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      go(to);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, last, go, onClose]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(() => setIndex((i) => Math.min(last, i + 1)), AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [isPlaying, index, last]);

  useEffect(() => {
    currentLineRef.current?.scrollIntoView({ block: 'nearest' });
    if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight;
  }, [index]);

  const output = step ? trace.output.slice(0, step.outputLength) : trace.output;
  const stopped = stoppedMessage(trace);
  const explanation = explainError(trace.error);
  // Line just executed, when it was in the same call as the current one.
  const doneLine = previous?.event === 'line' && previous.frames.at(-1)?.id === step?.frames.at(-1)?.id ? previous.line : null;

  return (
    <div className="tracer-backdrop" onClick={onClose}>
      <div ref={dialogRef} className="tracer" role="dialog" aria-modal="true" aria-labelledby="tracer-title" tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <header className="tracer-head">
          <div>
            <h2 id="tracer-title">한 줄씩 보기</h2>
            {trace.call && (
              <p>
                호출 <code>{trace.call}</code>
                {trace.expected !== undefined && <> · 기대 <code>{trace.expected}</code></>}
                {trace.result !== undefined && <> · 내 결과 <code>{trace.result}</code></>}
              </p>
            )}
          </div>
          <button type="button" className="tracer-icon" onClick={onClose} aria-label="닫기"><X size={20} /></button>
        </header>

        <div className="tracer-body">
          <div className="tracer-code">
            {trace.code.split('\n').map((text, i) => {
              const n = i + 1;
              const current = n === step?.line;
              const state = current ? (step.event === 'exception' ? 'is-error' : 'is-current') : n === doneLine ? 'is-done' : '';
              return (
                <div key={n} ref={current ? currentLineRef : undefined} className={`tracer-line ${state}`} aria-current={current ? 'step' : undefined}>
                  <span className="tracer-gutter">{current ? '▶' : ''}{n}</span>
                  <span>{text || ' '}</span>
                </div>
              );
            })}
          </div>

          <div className="tracer-state">
            {step?.frames.map((frame, i) => {
              const changes = changedVars(frame, previous);
              return (
                <div key={frame.id}>
                  {step.hiddenFrames > 0 && i === step.frames.length - INNER_FRAMES && (
                    <p className="tracer-muted">… 호출 {step.hiddenFrames.toLocaleString()}개 생략</p>
                  )}
                  <section className={`tracer-frame ${i === step.frames.length - 1 ? 'is-active' : ''}`}>
                    <h3>{frame.name}</h3>
                    {frame.vars.length === 0 && <p className="tracer-muted">아직 변수가 없어요</p>}
                    {frame.vars.map(([name, value]) => {
                      const old = changes.get(name);
                      return (
                        <div key={name} className={`tracer-var ${changes.has(name) ? 'is-changed' : ''}`}>
                          <span className="tracer-name">{name}</span>
                          <span className="tracer-value">
                            {old && <><del>{old}</del> → </>}
                            {value}
                          </span>
                        </div>
                      );
                    })}
                  </section>
                </div>
              );
            })}
            <section className="tracer-output">
              <h3>출력</h3>
              <pre ref={outputRef}>{output || <span className="tracer-muted">아직 출력이 없어요</span>}</pre>
            </section>
          </div>
        </div>

        <footer className="tracer-foot">
          {step && <p className="tracer-caption" aria-live={isPlaying ? 'off' : 'polite'}>{describeStep(step)}</p>}
          {atEnd && trace.error && (
            <div className="tracer-alert is-error">
              <pre>{trace.error}</pre>
              {explanation && <p>💡 {explanation}</p>}
            </div>
          )}
          {atEnd && stopped && <div className="tracer-alert">{stopped}</div>}
          {!step && !trace.error && !stopped && <p className="tracer-caption">실행할 코드가 없어요.</p>}
          {step && (
            <div className="tracer-controls">
              <button type="button" className="tracer-icon" onClick={() => go(0)} disabled={index === 0} aria-label="처음으로"><ChevronFirst size={18} /></button>
              <button type="button" className="tracer-icon" onClick={() => go(index - 1)} disabled={index === 0} aria-label="이전 단계"><ChevronLeft size={18} /></button>
              <button
                type="button"
                className="tracer-icon"
                onClick={() => {
                  if (atEnd) setIndex(0);
                  setPlaying(!isPlaying);
                }}
                disabled={last === 0}
                aria-label={isPlaying ? '일시 정지' : '자동 재생'}
              >
                {isPlaying ? <Pause size={18} /> : <Play size={18} />}
              </button>
              <button type="button" className="tracer-icon is-primary" onClick={() => go(index + 1)} disabled={atEnd} aria-label="다음 단계"><ChevronRight size={18} /></button>
              <button type="button" className="tracer-icon" onClick={() => go(last)} disabled={atEnd} aria-label="마지막으로"><ChevronLast size={18} /></button>
              <input type="range" min={0} max={last} value={index} onChange={(e) => go(Number(e.target.value))} aria-label="실행 단계" />
              <span className="tracer-count">{index + 1} / {last + 1}</span>
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}
