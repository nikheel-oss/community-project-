import { useState } from 'react';
import { Bookmark, ExternalLink, Search, X } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { LESSONS, QUIZ_QUESTIONS, SCHEMES } from '../data/constants';

export function SchemesPage() {
  const { data, updateData } = useFinance();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');

  const categories = ['All', 'Saved', ...new Set(SCHEMES.map((s) => s.category))];
  const q = search.trim().toLowerCase();

  const filtered = SCHEMES.map((scheme, index) => ({ scheme, index })).filter(({ scheme, index }) => {
    if (catFilter === 'Saved' && !data.savedSchemes.includes(index)) return false;
    if (catFilter !== 'All' && catFilter !== 'Saved' && scheme.category !== catFilter) return false;
    if (q) {
      const hay = `${scheme.name} ${scheme.category} ${scheme.summary}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const toggleSave = (idx: number) => {
    updateData((prev) => {
      const exists = prev.savedSchemes.includes(idx);
      return {
        ...prev,
        savedSchemes: exists
          ? prev.savedSchemes.filter((i) => i !== idx)
          : [...prev.savedSchemes, idx],
      };
    });
  };

  return (
    <div className="space-y-5">
      <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/20 text-xs text-amber-800 dark:text-amber-200">
        Scheme summaries are informational starting points. Eligibility, interest rates, and rules change periodically—always verify on the official government portal.
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search schemes by name or purpose..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] pl-9 pr-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="flex gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 max-w-full overflow-x-auto no-scrollbar">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCatFilter(c)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                catFilter === c
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(({ scheme, index }) => {
            const isSaved = data.savedSchemes.includes(index);
            return (
              <article
                key={scheme.name}
                className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {scheme.category} · {scheme.keyBenefit}
                    </p>
                    <button
                      type="button"
                      onClick={() => toggleSave(index)}
                      aria-label={isSaved ? 'Remove bookmark' : 'Bookmark scheme'}
                      aria-pressed={isSaved}
                      className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                        isSaved
                          ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15'
                          : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-2">
                    {scheme.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                    {scheme.summary}
                  </p>
                </div>

                <a
                  href={scheme.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  Official portal
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] py-12 text-center text-sm text-slate-500 dark:text-slate-400">
          {catFilter === 'Saved'
            ? 'No schemes bookmarked yet. Click the bookmark icon on any scheme card.'
            : 'No matching schemes found.'}
        </div>
      )}
    </div>
  );
}

export function LearnPage() {
  const { data, updateData } = useFinance();
  const [activeLessonIdx, setActiveLessonIdx] = useState<number | null>(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [pickedOption, setPickedOption] = useState<number | null>(null);

  const readCount = data.learn.read.length;
  const lesson = activeLessonIdx !== null ? LESSONS[activeLessonIdx] : null;
  const quizDone = quizIndex >= QUIZ_QUESTIONS.length;
  const currentQuestion = !quizDone ? QUIZ_QUESTIONS[quizIndex] : null;

  const markRead = (idx: number) => {
    updateData((prev) => {
      if (prev.learn.read.includes(idx)) return prev;
      return {
        ...prev,
        learn: { ...prev.learn, read: [...prev.learn.read, idx] },
      };
    });
  };

  const handleAnswer = (optIdx: number) => {
    if (pickedOption !== null || !currentQuestion) return;
    setPickedOption(optIdx);
    const nextScore = optIdx === currentQuestion.correctIndex ? quizScore + 1 : quizScore;
    if (optIdx === currentQuestion.correctIndex) {
      setQuizScore(nextScore);
    }
    if (quizIndex === QUIZ_QUESTIONS.length - 1 && nextScore > data.learn.best) {
      updateData((prev) => ({
        ...prev,
        learn: { ...prev.learn, best: nextScore },
      }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300 font-num whitespace-nowrap">
          {readCount} of {LESSONS.length} lessons completed
        </span>
        <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${(readCount / LESSONS.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {LESSONS.map((l, idx) => {
          const isRead = data.learn.read.includes(idx);
          return (
            <button
              key={l.title}
              type="button"
              onClick={() => setActiveLessonIdx(idx)}
              className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] hover:border-emerald-500/50 p-5 text-left transition-colors flex flex-col justify-between"
            >
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {l.readTime} · {isRead ? 'Completed' : 'Unread'}
                </p>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                  {l.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                  {l.summary}
                </p>
              </div>
              <span className="mt-4 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Read lesson →
              </span>
            </button>
          );
        })}
      </div>

      {/* Knowledge Check Quiz */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111622] p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Quick knowledge check</h2>
          <span className="text-xs font-num text-slate-500 dark:text-slate-400">
            {data.learn.best > 0 ? `Best: ${data.learn.best}/${QUIZ_QUESTIONS.length}` : `${QUIZ_QUESTIONS.length} questions`}
          </span>
        </div>

        {quizDone ? (
          <div className="py-6 text-center space-y-3">
            <p className="text-lg font-bold text-slate-900 dark:text-slate-100 font-num">
              Score: {quizScore} / {QUIZ_QUESTIONS.length}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {quizScore >= QUIZ_QUESTIONS.length - 1
                ? 'Strong grasp of core personal finance fundamentals.'
                : 'Review the short lessons above and try again anytime.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuizIndex(0);
                setQuizScore(0);
                setPickedOption(null);
              }}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
            >
              Retake quiz
            </button>
          </div>
        ) : (
          currentQuestion && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-num">
                  Question {quizIndex + 1} of {QUIZ_QUESTIONS.length}
                </span>
                <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500"
                    style={{ width: `${(quizIndex / QUIZ_QUESTIONS.length) * 100}%` }}
                  />
                </div>
              </div>

              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {currentQuestion.question}
              </p>

              <div className="space-y-2">
                {currentQuestion.options.map((opt, idx) => {
                  let cls =
                    'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600';
                  if (pickedOption !== null) {
                    if (idx === currentQuestion.correctIndex) {
                      cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
                    } else if (idx === pickedOption) {
                      cls = 'border-rose-500 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300';
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={pickedOption !== null}
                      onClick={() => handleAnswer(idx)}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-xs font-medium transition-colors ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {pickedOption !== null && (
                <div className="pt-2 space-y-3">
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {pickedOption === currentQuestion.correctIndex ? 'Correct. ' : 'Not quite. '}
                    {currentQuestion.explanation}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuizIndex((i) => i + 1);
                      setPickedOption(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                  >
                    {quizIndex === QUIZ_QUESTIONS.length - 1 ? 'See results' : 'Next question'}
                  </button>
                </div>
              )}
            </div>
          )
        )}
      </section>

      {/* Lesson Reader Modal */}
      {lesson && activeLessonIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActiveLessonIdx(null)}
        >
          <div
            className="w-full sm:max-w-lg bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl p-6 shadow-2xl max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{lesson.readTime}</p>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {lesson.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveLessonIdx(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {lesson.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => markRead(activeLessonIdx)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
              >
                {data.learn.read.includes(activeLessonIdx) ? 'Completed' : 'Mark as read'}
              </button>
              {activeLessonIdx < LESSONS.length - 1 && (
                <button
                  type="button"
                  onClick={() => {
                    markRead(activeLessonIdx);
                    setActiveLessonIdx(activeLessonIdx + 1);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  Next lesson →
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
