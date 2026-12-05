import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { smartQuizAPI, topicsAPI } from '../api';
import { Zap, ChevronRight, CheckCircle, XCircle, Loader, RotateCcw, ArrowRight, Lightbulb, TrendingUp, AlertTriangle, Trophy } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';

const DIFF_COLORS = {
  easy: 'bg-emerald-100 text-emerald-700',
  medium: 'bg-amber-100 text-amber-700',
  hard: 'bg-purple-100 text-purple-700',
};

const Q_TYPE_BADGE = {
  mcq: { label: 'Multiple Choice', color: 'bg-blue-100 text-blue-700' },
  application: { label: 'Application', color: 'bg-purple-100 text-purple-700' },
  problem_solving: { label: 'Problem Solving', color: 'bg-orange-100 text-orange-700' },
};

export default function SmartQuizPage() {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const [topic, setTopic] = useState(null);
  const [phase, setPhase] = useState('config'); // config | quiz | result
  const [questions, setQuestions] = useState([]);
  const [adaptiveInfo, setAdaptiveInfo] = useState(null);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [targetWeak, setTargetWeak] = useState(true);
  const [showHint, setShowHint] = useState({});

  useEffect(() => {
    topicsAPI.get(topicId).then(r => setTopic(r.data)).catch(() => toast.error('Topic not found'));
  }, [topicId]);

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const r = await smartQuizAPI.questions({
        topic_id: parseInt(topicId),
        count: 5,
        target_weak_concepts: targetWeak,
      });
      setQuestions(r.data.questions);
      setAdaptiveInfo(r.data.adaptive_profile);
      setAnswers({});
      setCurrent(0);
      setShowHint({});
      setPhase('quiz');
    } catch {
      toast.error('Failed to load questions');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length < questions.length) {
      toast.error('Answer all questions before submitting');
      return;
    }
    setSubmitting(true);
    try {
      const questionResults = questions.map((q, i) => ({
        question_id: q.id,
        is_correct: q.id >= 9000 ? (answers[i] === 0) : (answers[i] === q.correct_answer),
        chosen_answer: answers[i],
        concept_tags: q.weak_concept_tags || [],
      }));
      const res = await smartQuizAPI.submit({
        topic_id: parseInt(topicId),
        question_results: questionResults,
        difficulty_used: adaptiveInfo?.difficulty || questions[0]?.difficulty || 'medium',
      });
      setResult(res.data);
      setPhase('result');
    } catch {
      toast.error('Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  };

  if (phase === 'config') return (
    <div className="p-6 max-w-2xl mx-auto animate-fade-in">
      <div className="card">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow">
            <Zap className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Smart Adaptive Quiz</h1>
          <p className="text-slate-500 mt-1">{topic?.name} · {topic?.subject}</p>
        </div>

        {/* Feature 1 info */}
        <div className="bg-primary-50 border border-primary-200 rounded-xl p-4 mb-6">
          <p className="text-sm font-semibold text-primary-700 mb-1">🤖 How the Smart Quiz Works</p>
          <ul className="text-xs text-primary-600 space-y-1">
            <li>• AI automatically picks the right difficulty for your level</li>
            <li>• Questions target your weak concepts for focused practice</li>
            <li>• Questions rotate — you won't see the same ones repeatedly</li>
            <li>• Your level updates based on your performance</li>
          </ul>
        </div>

        {/* Options */}
        <div className="mb-6">
          <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
            <input type="checkbox" checked={targetWeak} onChange={e => setTargetWeak(e.target.checked)}
              className="w-4 h-4 accent-primary-600" />
            <div>
              <p className="text-sm font-medium text-slate-900">🎯 Target Weak Concepts</p>
              <p className="text-xs text-slate-400">Focus on areas you've struggled with previously</p>
            </div>
          </label>
        </div>

        <button onClick={loadQuestions} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
          {loading ? <><Loader className="w-4 h-4 animate-spin" /> Loading Questions...</> : <>Start Smart Quiz <ChevronRight className="w-4 h-4" /></>}
        </button>
      </div>
    </div>
  );

  if (phase === 'quiz') {
    const q = questions[current];
    const qTypeMeta = Q_TYPE_BADGE[q?.question_type] || Q_TYPE_BADGE.mcq;
    return (
      <div className="p-6 max-w-2xl mx-auto animate-fade-in">
        {/* Adaptive info banner */}
        {adaptiveInfo && (
          <div className="mb-4 bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center gap-4 text-xs text-slate-500">
            <span>Level: <strong className="text-primary-600">{adaptiveInfo.current_level}</strong></span>
            <span>Avg Score: <strong>{adaptiveInfo.avg_recent_score}%</strong></span>
            {adaptiveInfo.weak_concepts?.length > 0 && (
              <span className="flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 text-amber-500" />
                Targeting: <strong>{adaptiveInfo.weak_concepts.slice(0,2).join(', ')}</strong>
              </span>
            )}
          </div>
        )}

        {/* Progress */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm text-slate-500">Question {current + 1} of {questions.length}</span>
            <div className="flex items-center gap-2">
              <span className={`badge ${DIFF_COLORS[q?.difficulty]}`}>{q?.difficulty}</span>
              <span className={`badge ${qTypeMeta.color}`}>{qTypeMeta.label}</span>
            </div>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all" style={{ width: `${((current + 1) / questions.length) * 100}%` }} />
          </div>
        </div>

        <div className="card">
          {/* Weak concept tag */}
          {q?.weak_concept_tags?.length > 0 && (
            <div className="flex items-center gap-1.5 mb-3">
              <span className="text-xs text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                🎯 Targeting: {q.weak_concept_tags.slice(0,2).join(', ')}
              </span>
            </div>
          )}

          <h2 className="text-lg font-semibold text-slate-900 mb-5 leading-snug">{q?.text}</h2>
          <div className="space-y-3 mb-5">
            {q?.options.map((opt, idx) => (
              <button key={idx} onClick={() => setAnswers(p => ({ ...p, [current]: idx }))}
                className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all text-sm font-medium ${
                  answers[current] === idx
                    ? 'border-amber-500 bg-amber-50 text-amber-700'
                    : 'border-slate-200 hover:border-amber-300 text-slate-700'
                }`}>
                <span className="font-bold mr-2">{String.fromCharCode(65 + idx)}.</span> {opt}
              </button>
            ))}
          </div>

          {/* Hint (shown for beginners / struggling students) */}
          {q?.hint && (
            <div className="mb-4">
              {showHint[current] ? (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2">
                  <Lightbulb className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-amber-700">{q.hint}</p>
                </div>
              ) : (
                <button onClick={() => setShowHint(p => ({ ...p, [current]: true }))}
                  className="text-xs text-amber-600 font-medium flex items-center gap-1 hover:text-amber-700">
                  <Lightbulb className="w-3.5 h-3.5" /> Show Hint
                </button>
              )}
            </div>
          )}

          <div className="flex gap-3">
            {current > 0 && <button onClick={() => setCurrent(p => p - 1)} className="btn-secondary">← Back</button>}
            {current < questions.length - 1 ? (
              <button onClick={() => setCurrent(p => p + 1)} disabled={answers[current] === undefined}
                className="btn-primary ml-auto flex items-center gap-2">
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={handleSubmit} disabled={submitting || Object.keys(answers).length < questions.length}
                className="btn-primary ml-auto flex items-center gap-2">
                {submitting ? <><Loader className="w-4 h-4 animate-spin" /> Analysing...</> : 'Submit Quiz'}
              </button>
            )}
          </div>
        </div>

        {/* Dots */}
        <div className="flex gap-2 mt-4 justify-center">
          {questions.map((_, i) => (
            <button key={i} onClick={() => setCurrent(i)}
              className={`w-7 h-7 rounded-full text-xs font-bold ${
                i === current ? 'bg-amber-500 text-white' :
                answers[i] !== undefined ? 'bg-amber-200 text-amber-700' : 'bg-slate-200 text-slate-500'
              }`}>{i + 1}</button>
          ))}
        </div>
      </div>
    );
  }

  if (phase === 'result' && result) {
    const pct = result.score;
    const isGood = pct >= 80;
    const isOk = pct >= 60;

    return (
      <div className="p-6 max-w-2xl mx-auto animate-fade-in space-y-4">
        <div className="card text-center py-8">
          <div className="text-5xl mb-3">{isGood ? '🏆' : isOk ? '👍' : '💪'}</div>
          <h1 className="text-2xl font-bold text-slate-900">{isGood ? 'Outstanding!' : isOk ? 'Well Done!' : 'Keep Going!'}</h1>
          <p className="text-slate-500 mt-1 mb-5">{result.next_action}</p>

          {/* Score grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
            {[
              { label: 'Score', value: `${pct.toFixed(0)}%`, color: isGood ? 'text-emerald-600' : isOk ? 'text-amber-600' : 'text-red-500' },
              { label: '+Points', value: `+${result.points_earned}`, color: 'text-primary-600' },
              { label: 'Level', value: result.new_level, color: 'text-purple-600' },
              { label: 'Correct', value: `${result.correct}/${result.total}`, color: 'text-slate-700' },
            ].map(s => (
              <div key={s.label} className="bg-slate-50 rounded-xl p-3">
                <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
                <div className="text-xs text-slate-400 mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Level change banner */}
          {result.level_changed && (
            <div className={`mb-4 p-3 rounded-xl border-2 font-semibold text-sm ${
              result.new_level > result.old_level
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : 'bg-amber-50 border-amber-300 text-amber-700'
            }`}>
              {result.new_level > result.old_level ? '🎉 Level Up! ' : '📉 Level Adjusted: '}
              {result.old_level} → {result.new_level}
              {result.level_change_reason && <p className="text-xs font-normal mt-1 opacity-80">{result.level_change_reason}</p>}
            </div>
          )}

          {result.badges_earned?.length > 0 && (
            <div className="mb-4 flex items-center justify-center gap-2">
              {result.badges_earned.map(b => (
                <span key={b} className="badge bg-amber-100 text-amber-700 text-sm px-3 py-1">🏅 {b.replace('_', ' ')}</span>
              ))}
            </div>
          )}
        </div>

        {/* Concept analysis */}
        {(result.weak_concepts?.length > 0 || result.strong_concepts?.length > 0) && (
          <div className="grid sm:grid-cols-2 gap-4">
            {result.weak_concepts?.length > 0 && (
              <div className="card border-amber-200">
                <h3 className="text-sm font-semibold text-amber-700 mb-2 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> Needs Improvement
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {result.weak_concepts.map(c => (
                    <span key={c} className="badge bg-amber-50 text-amber-700 border border-amber-200">{c}</span>
                  ))}
                </div>
              </div>
            )}
            {result.strong_concepts?.length > 0 && (
              <div className="card border-emerald-200">
                <h3 className="text-sm font-semibold text-emerald-700 mb-2 flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4" /> Concepts Mastered
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {result.strong_concepts.map(c => (
                    <span key={c} className="badge bg-emerald-50 text-emerald-700 border border-emerald-200">{c}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Question breakdown */}
        <div className="card">
          <h3 className="font-semibold text-slate-900 mb-3">Question Breakdown</h3>
          <div className="space-y-2">
            {questions.map((q, i) => {
              const qr = result.question_feedback?.[i];
              return (
                <div key={i} className={`flex items-start gap-3 p-3 rounded-xl ${qr?.is_correct ? 'bg-emerald-50' : 'bg-red-50'}`}>
                  {qr?.is_correct
                    ? <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                    : <XCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-700 line-clamp-2">{q.text}</p>
                    {!qr?.is_correct && qr?.explanation && (
                      <p className="text-xs text-slate-500 mt-1">💡 {qr.explanation}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pb-4">
          <button onClick={() => { setPhase('config'); setResult(null); }} className="btn-secondary flex items-center gap-2 justify-center">
            <RotateCcw className="w-4 h-4" /> New Quiz
          </button>
          <button onClick={() => navigate(`/learn/${topicId}`)} className="btn-primary flex items-center gap-2 justify-center">
            Back to Learning <ArrowRight className="w-4 h-4" />
          </button>
          <button onClick={() => navigate(`/progression/${topicId}`)} className="btn-secondary flex items-center gap-2 justify-center">
            <TrendingUp className="w-4 h-4" /> View Progression
          </button>
        </div>
      </div>
    );
  }

  return null;
}
