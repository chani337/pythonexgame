import { useLayoutEffect, useEffect, useMemo, useState } from 'react';
import { Search, CheckCircle2, ChevronRight, FileCode, CheckSquare, HelpCircle, ArrowUp, Star, Sparkles } from 'lucide-react';
import type { Problem } from '../data/problems';
import { filterProblems, problemTrack } from '../data/problems';
import { recentProblemIds, NEW_BADGE_DAYS } from '../data/changelog';

interface ProblemListProps {
  problems: Problem[];
  solvedIds: string[];
  reviewIds?: string[];
  onToggleReview?: (problemId: string) => void;
  onSelectProblem: (problem: Problem) => void;
  selectedLanguage: string;
  setSelectedLanguage: (language: string) => void;
  selectedDifficulty: string;
  setSelectedDifficulty: (difficulty: string) => void;
  selectedType: string;
  setSelectedType: (type: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  initialScrollPos?: number;
}

export default function ProblemList({
  problems,
  solvedIds,
  reviewIds = [],
  onToggleReview,
  onSelectProblem,
  selectedLanguage,
  setSelectedLanguage,
  selectedDifficulty,
  setSelectedDifficulty,
  selectedType,
  setSelectedType,
  searchQuery,
  setSearchQuery,
  initialScrollPos,
}: ProblemListProps) {
  // Restore scroll position when returning to problem list
  useLayoutEffect(() => {
    if (initialScrollPos && initialScrollPos > 0) {
      const mainEl = document.querySelector('.main-content');
      if (mainEl) {
        mainEl.scrollTop = initialScrollPos;
      }
    }
  }, [initialScrollPos]);

  // Show a "scroll to top" button once the long problem list has been scrolled past
  const [showScrollTop, setShowScrollTop] = useState(false);
  useEffect(() => {
    const mainEl = document.querySelector('.main-content');
    if (!mainEl) return;
    const handleScroll = () => setShowScrollTop(mainEl.scrollTop > 400);
    handleScroll();
    mainEl.addEventListener('scroll', handleScroll);
    return () => mainEl.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    document.querySelector('.main-content')?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 오답노트: 별표 표시했거나 틀렸던 문제만 보기 (다른 필터와 함께 적용됨)
  const [reviewOnly, setReviewOnly] = useState(false);
  // 새 문제: added in a release within NEW_BADGE_DAYS (src/data/changelog.ts).
  const recentIds = useMemo(() => recentProblemIds(), []);
  const [newOnly, setNewOnly] = useState(false);

  // Filter logic (shared with App.tsx's next/prev navigation via filterProblems)
  const filteredProblems = filterProblems(problems, {
    language: selectedLanguage,
    difficulty: selectedDifficulty,
    type: selectedType,
    search: searchQuery,
  })
    .filter((p) => !reviewOnly || reviewIds.includes(p.id))
    .filter((p) => !newOnly || recentIds.has(p.id));

  // Rendering all ~230 problem cards at once is what actually makes switching
  // to this tab slow (measured ~650ms of main-thread blocking on a throttled
  // mobile CPU) -- only render a page at a time. If we're restoring a scroll
  // position from before the user opened a problem, render everything so the
  // restore isn't cut short by a short, paginated list.
  const [visibleCount, setVisibleCount] = useState<number>(() =>
    initialScrollPos && initialScrollPos > 0 ? Infinity : 30
  );
  const visibleProblems = filteredProblems.slice(0, visibleCount);

  const getProblemTypeLabel = (type: string) => {
    switch (type) {
      case 'coding':
        return { text: '코딩 실습', icon: FileCode, color: '#0969da' };
      case 'quiz':
        return { text: '객관식 퀴즈', icon: HelpCircle, color: '#8250df' };
      case 'fill':
        return { text: '빈칸 채우기', icon: CheckSquare, color: '#9a6700' };
      default:
        return { text: '실습', icon: FileCode, color: '#57606a' };
    }
  };

  const getLanguageLabel = (language?: string) => {
    switch (language) {
      case 'sql':
        return { text: 'SQL', color: '#0969da', bg: '#ddf4ff' };
      case 'java':
        return { text: 'Java', color: '#b07219', bg: '#fbf1e0' };
      case 'js':
        return { text: 'JS', color: '#8a6d00', bg: '#f0db4f' };
      case 'algorithm':
        return { text: '알고리즘', color: '#cf222e', bg: '#ffebe9' };
      case 'c':
        return { text: 'C', color: '#5c6bc0', bg: '#e8eaf6' };
      case 'html':
        return { text: 'HTML', color: '#c2410c', bg: '#ffedd5' };
      case 'css':
        return { text: 'CSS', color: '#1d4ed8', bg: '#dbeafe' };
      case 'pylib':
        return { text: 'Python Lib', color: '#0e7490', bg: '#cffafe' };
      case 'rust':
        return { text: 'Rust', color: '#b23a17', bg: '#ffe4d9' };
      default:
        return { text: 'Python', color: '#1a7f37', bg: '#dafbe1' };
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', flex: 1 }}>
      {/* Title Header */}
      <div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: '700', fontFamily: 'var(--font-display)', marginBottom: '0.25rem', color: '#1a1a1a' }}>
          코딩 문제 학습
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
          Python · SQL · Java · C · HTML · CSS · JS · Rust, 기초부터 고급까지 다양한 문제를 해결하고 실전 역량을 강화하세요.
        </p>
      </div>

      {/* Filter and Search Panel */}
      <div
        className="glass-card"
        style={{
          padding: '1.25rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
          borderRadius: '0px',
        }}
      >
        {/* Left Side: Buttons Filters */}
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', minWidth: 0, maxWidth: '100%' }}>
          {/* Language Group */}
          <div className="filter-group" style={{ display: 'flex', flexWrap: 'wrap', maxWidth: '100%', background: '#f4f4f6', padding: '3px', borderRadius: '0px', border: '1px solid var(--border-subtle)' }}>
            {[
              { id: 'all', name: '전체 언어' },
              { id: 'python', name: 'Python' },
              { id: 'pylib', name: 'Python Lib', title: 'NumPy · Pandas · Matplotlib' },
              { id: 'sql', name: 'SQL' },
              { id: 'java', name: 'Java' },
              { id: 'c', name: 'C' },
              { id: 'html', name: 'HTML' },
              { id: 'css', name: 'CSS' },
              { id: 'js', name: 'JS' },
              { id: 'rust', name: 'Rust' },
              { id: 'algorithm', name: '알고리즘' },
            ].map((lang: { id: string; name: string; title?: string }) => (
              <button
                key={lang.id}
                title={lang.title}
                onClick={() => setSelectedLanguage(lang.id)}
                style={{
                  padding: '0.4rem 0.85rem',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  whiteSpace: 'nowrap',
                  borderRadius: '0px',
                  border: 'none',
                  cursor: 'pointer',
                  background: selectedLanguage === lang.id ? '#1a1a1a' : 'transparent',
                  color: selectedLanguage === lang.id ? '#ffffff' : 'var(--text-secondary)',
                  transition: 'all 0.2s ease',
                }}
              >
                {lang.name}
              </button>
            ))}
          </div>

          {/* Difficulty Group */}
          <div className="filter-group" style={{ display: 'flex', flexWrap: 'wrap', maxWidth: '100%', background: '#f4f4f6', padding: '3px', borderRadius: '0px', border: '1px solid var(--border-subtle)' }}>
            {[
              { id: 'all', name: '전체 난이도' },
              { id: 'basic', name: '기초' },
              { id: 'intermediate', name: '중급' },
              { id: 'advanced', name: '고급' },
              { id: 'expert', name: '챌린지' },
            ].map((diff) => (
              <button
                key={diff.id}
                onClick={() => setSelectedDifficulty(diff.id)}
                style={{
                  padding: '0.4rem 0.85rem',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  whiteSpace: 'nowrap',
                  borderRadius: '0px',
                  border: 'none',
                  cursor: 'pointer',
                  background: selectedDifficulty === diff.id ? '#1a1a1a' : 'transparent',
                  color: selectedDifficulty === diff.id ? '#ffffff' : 'var(--text-secondary)',
                  transition: 'all 0.2s ease',
                }}
              >
                {diff.name}
              </button>
            ))}
          </div>

          {/* Type Group */}
          <div className="filter-group" style={{ display: 'flex', flexWrap: 'wrap', maxWidth: '100%', background: '#f4f4f6', padding: '3px', borderRadius: '0px', border: '1px solid var(--border-subtle)' }}>
            {[
              { id: 'all', name: '전체 형태' },
              { id: 'coding', name: '코딩 실습' },
              { id: 'quiz', name: '퀴즈' },
              { id: 'fill', name: '빈칸 채우기' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setSelectedType(t.id)}
                style={{
                  padding: '0.4rem 0.85rem',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  whiteSpace: 'nowrap',
                  borderRadius: '0px',
                  border: 'none',
                  cursor: 'pointer',
                  background: selectedType === t.id ? '#1a1a1a' : 'transparent',
                  color: selectedType === t.id ? '#ffffff' : 'var(--text-secondary)',
                  transition: 'all 0.2s ease',
                }}
              >
                {t.name}
              </button>
            ))}
          </div>

          {/* Review-only toggle */}
          <button
            onClick={() => setReviewOnly((prev) => !prev)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.4rem 0.85rem',
              fontSize: '0.8rem',
              fontWeight: '600',
              borderRadius: '0px',
              border: '1px solid',
              borderColor: reviewOnly ? '#e8a90c' : 'var(--border-subtle)',
              cursor: 'pointer',
              background: reviewOnly ? '#fff8e6' : '#f4f4f6',
              color: reviewOnly ? '#a66908' : 'var(--text-secondary)',
              transition: 'all 0.2s ease',
            }}
          >
            <Star size={14} fill={reviewOnly ? '#e8a90c' : 'none'} />
            오답노트 {reviewIds.length > 0 && `(${reviewIds.length})`}
          </button>
          {recentIds.size > 0 && (
            <button
              onClick={() => setNewOnly((prev) => !prev)}
              title={`최근 ${NEW_BADGE_DAYS}일 안에 추가된 문제만 보기`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.4rem 0.85rem',
                fontSize: '0.8rem',
                fontWeight: '600',
                borderRadius: '0px',
                border: '1px solid',
                borderColor: newOnly ? '#1a1a1a' : 'var(--border-subtle)',
                cursor: 'pointer',
                background: newOnly ? '#1a1a1a' : '#f4f4f6',
                color: newOnly ? '#ffffff' : 'var(--text-secondary)',
                transition: 'all 0.2s ease',
              }}
            >
              <Sparkles size={14} />
              새 문제 ({recentIds.size})
            </button>
          )}
        </div>

        {/* Right Side: Search Input */}
        <div style={{ position: 'relative', width: '280px', maxWidth: '100%' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            type="text"
            placeholder="제목 또는 키워드 검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="glass-input"
            style={{
              width: '100%',
              paddingLeft: '2.25rem',
              fontSize: '0.82rem',
              boxSizing: 'border-box',
              height: '38px',
            }}
          />
        </div>
      </div>

      {/* Problems Count */}
      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', gap: '0.5rem', fontWeight: '500' }}>
        <span>검색 결과:</span>
        <span style={{ color: '#1a1a1a', fontWeight: '700' }}>{filteredProblems.length}개</span>
        <span>/ 전체 {problems.length}개</span>
      </div>

      {/* Problem Cards Grid */}
      {filteredProblems.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))',
            gap: '1rem',
          }}
        >
          {visibleProblems.map((problem) => {
            const isSolved = solvedIds.includes(problem.id);
            const isReview = reviewIds.includes(problem.id);
            const typeInfo = getProblemTypeLabel(problem.type);
            const TypeIcon = typeInfo.icon;
            const langInfo = getLanguageLabel(problemTrack(problem));

            // Set left border color based on difficulty
            let diffBorderColor = 'var(--border-subtle)';
            if (isSolved) {
              diffBorderColor = '#1a7f37';
            } else {
              if (problem.difficulty === 'basic') diffBorderColor = '#0f766e';
              else if (problem.difficulty === 'intermediate') diffBorderColor = '#a66908';
              else if (problem.difficulty === 'advanced') diffBorderColor = '#cf222e';
              else if (problem.difficulty === 'expert') diffBorderColor = '#1a1a1a';
            }

            return (
              <div
                key={problem.id}
                className={isSolved ? 'glass-card problem-card-solved' : 'glass-card'}
                style={{
                  padding: '1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1.25rem',
                  position: 'relative',
                  borderRadius: '0px',
                  borderLeft: `4px solid ${diffBorderColor}`,
                }}
              >
                {/* Top-right badges: review star + solved check */}
                <div style={{ position: 'absolute', right: '1.5rem', top: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  {onToggleReview && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleReview(problem.id);
                      }}
                      title={isReview ? '오답노트에서 제거' : '오답노트에 추가'}
                      style={{
                        background: isReview ? '#fff8e6' : 'transparent',
                        border: '1px solid',
                        borderColor: isReview ? '#e8a90c' : 'var(--border-subtle)',
                        color: '#a66908',
                        padding: '0.3rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Star size={13} fill={isReview ? '#e8a90c' : 'none'} />
                    </button>
                  )}
                  {isSolved && (
                    <span title="해결한 문제" style={{ display: 'flex' }}>
                      <CheckCircle2 size={18} color="#1a7f37" />
                    </span>
                  )}
                </div>

                {/* Problem Info */}
                <div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: '700',
                        color: langInfo.color,
                        background: langInfo.bg,
                        padding: '0.15rem 0.45rem',
                        letterSpacing: '0.03em',
                      }}
                    >
                      {langInfo.text}
                    </span>
                    {recentIds.has(problem.id) && (
                      <span style={{ fontSize: '0.62rem', fontWeight: 800, color: '#ffffff', background: '#cf222e', padding: '0.15rem 0.4rem', letterSpacing: '0.06em' }}>
                        NEW
                      </span>
                    )}
                    <span className={`badge badge-${problem.difficulty}`}>
                      {problem.difficulty === 'basic' ? '기초' : problem.difficulty === 'intermediate' ? '중급' : problem.difficulty === 'advanced' ? '고급' : '챌린지'}
                    </span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: '600' }}>
                      {problem.category}
                    </span>
                  </div>

                  <h3
                    style={{
                      fontSize: '0.95rem',
                      fontWeight: '700',
                      color: '#1a1a1a',
                      marginBottom: '0.5rem',
                      paddingRight: isSolved ? '2rem' : '0px',
                      lineHeight: '1.4',
                    }}
                  >
                    {problem.title}
                  </h3>

                  <p
                    style={{
                      fontSize: '0.8rem',
                      color: 'var(--text-secondary)',
                      lineHeight: '1.5',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                    }}
                  >
                    {/* Card preview: drop the column/value tables some SQL problems spell out. */}
                    {problem.description.split('\n').filter((l) => !l.trim().startsWith('|')).join(' ').replace(/\s+/g, ' ').trim()}
                  </p>
                </div>

                {/* Button Action */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: '0.85rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: typeInfo.color, fontSize: '0.75rem', fontWeight: '600' }}>
                    <TypeIcon size={14} />
                    <span>{typeInfo.text}</span>
                  </div>

                  <button
                    onClick={() => onSelectProblem(problem)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#1a1a1a',
                      fontWeight: '700',
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.1rem',
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.textDecoration = 'underline';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.textDecoration = 'none';
                    }}
                  >
                    Solve
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {filteredProblems.length > visibleProblems.length && (
        <button
          onClick={() => setVisibleCount((prev) => prev + 30)}
          className="btn-secondary"
          style={{
            alignSelf: 'center',
            padding: '0.7rem 2rem',
            fontSize: '0.85rem',
          }}
        >
          더 보기 ({filteredProblems.length - visibleProblems.length}개 남음)
        </button>
      )}

      {filteredProblems.length === 0 && (
        <div
          className="glass-card"
          style={{
            padding: '4rem 2rem',
            textAlign: 'center',
            color: 'var(--text-secondary)',
            fontSize: '0.9rem',
            borderRadius: '0px',
          }}
        >
          {newOnly && !reviewOnly
            ? '조건에 맞는 새 문제가 없습니다. 언어·난이도 필터를 확인해 보세요.'
            : reviewOnly
            ? '오답노트가 비어있습니다. 문제를 풀다가 틀리면 자동으로 추가되거나, ⭐ 버튼으로 직접 표시할 수 있어요.'
            : '검색 및 필터 조건에 부합하는 문제가 없습니다.'}
        </div>
      )}

      {showScrollTop && (
        <button onClick={scrollToTop} className="scroll-top-btn" title="맨 위로">
          <ArrowUp size={20} />
        </button>
      )}
    </div>
  );
}
