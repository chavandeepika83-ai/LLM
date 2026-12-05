import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { quizAPI, topicsAPI } from '../api';
import {
  Zap, ChevronRight, CheckCircle, XCircle, Loader, Trophy,
  RotateCcw, ArrowRight, Lightbulb, AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import ReactMarkdown from 'react-markdown';

const DIFF_COLORS = {
  easy: 'bg-emerald-100 text-emerald-700',
  medium: 'bg-amber-100 text-amber-700',
  hard: 'bg-purple-100 text-purple-700',
};

export default function QuizPage() {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const [topic, setTopic] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [phase, setPhase] = useState('config'); // config | quiz | review | result
  const [current, setCurrent] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [difficulty, setDifficulty] = useState('adaptive');
  const [showHint, setShowHint] = useState({});

  useEffect(() => {
    topicsAPI.get(topicId).then(r => setTopic(r.data)).catch(() => toast.error('Topic not found'));
  }, [topicId]);

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const r = await quizAPI.questions(topicId, difficulty, 5);
      setQuestions(r.data);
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
      const res = await quizAPI.submit({
        topic_id: parseInt(topicId),
        question_ids: questions.map(q => q.id),
        answers: questions.map((_, i) => answers[i] ?? 0),
        difficulty_level: difficulty === 'adaptive' ? (questions[0]?.difficulty || 'medium') : difficulty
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
          <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Zap className="w-7 h-7 text-amber-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Adaptive Quiz</h1>
          <p className="text-slate-500 mt-1">{topic?.name} · {topic?.subject}</p>
        </div>

        <div className="mb-6">
          <p className="text-sm font-medium text-slate-700 mb-3">Select Difficulty</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { id: 'adaptive', label: '🤖 Adaptive', desc: 'AI picks for you', color: 'border-primary-400 bg-primary-50 text-primary-700' },
              { id: 'easy', label: '🌱 Easy', desc: 'Basic concepts', color: 'border-emerald-400 bg-emerald-50 text-emerald-700' },
              { id: 'medium', label: '⚡ Medium', desc: 'Applied concepts', color: 'border-amber-400 bg-amber-50 text-amber-700' },
              { id: 'hard', label: '🚀 Hard', desc: 'Advanced problems', color: 'border-purple-400 bg-purple-50 text-purple-700' },
            ].map(d => (
              <button key={d.id} onClick={() => setDifficulty(d.id)}
                className={`p-3 rounded-xl border-2 text-center transition-all ${difficulty === d.id ? d.color : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'}`}>
                <div className="text-sm font-semibold">{d.label}</div>
                <div className="text-xs opacity-70 mt-0.5">{d.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-slate-50 rounded-xl p-4 mb-6 grid grid-cols-3 gap-4 text-center text-sm">
          <div><div className="font-bold text-slate-900">5</div><div className="text-slate-400 text-xs">Questions</div></div>
          <div><div className="font-bold text-slate-900">Adaptive</div><div className="text-slate-400 text-xs">Difficulty</div></div>
          <div><div className="font-bold text-slate-900">Points</div><div className="text-slate-400 text-xs">Rewarded</div></div>
        </div>

        <button onClick={loadQuestions} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
          {loading ? <><Loader className="w-4 h-4 animate-spin" /> Loading Questions...</> : <>Start Quiz <ChevronRight className="w-4 h-4" /></>}
        </button>
      </div>
    </div>
  );

  if (phase === 'quiz') {
    const q = questions[current];
    return (
      <div className="p-6 max-w-2xl mx-auto animate-fade-in">
        {/* Progress */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-500">Question {current + 1} of {questions.length}</span>
            <span className={`badge ${DIFF_COLORS[q.difficulty] || ''}`}>{q.difficulty}</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-amber-500 rounded-full progress-bar" style={{ width: `${((current + 1) / questions.length) * 100}%` }} />
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold text-slate-900 mb-5 leading-snug">{q.text}</h2>
          <div className="space-y-3 mb-5">
            {q.options.map((opt, idx) => (
              <button key={idx} onClick={() => setAnswers(p => ({ ...p, [current]: idx }))}
                className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all text-sm font-medium ${
                  answers[current] === idx
                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                    : 'border-slate-200 hover:border-primary-300 text-slate-700'
                }`}>
                <span className="font-bold mr-2">{String.fromCharCode(65 + idx)}.</span>
                {opt}
              </button>
            ))}
          </div>

          {/* Hint */}
          {q.hint && (
            <div className="mb-4">
              {showHint[current] ? (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                  <div className="flex items-start gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-amber-700">{q.hint}</p>
                  </div>
                </div>
              ) : (
                <button onClick={() => setShowHint(p => ({ ...p, [current]: true }))}
                  className="text-xs text-amber-600 hover:text-amber-700 flex items-center gap-1 font-medium">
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
                {submitting ? <><Loader className="w-4 h-4 animate-spin" /> Submitting...</> : 'Submit Quiz'}
              </button>
            )}
          </div>
        </div>

        {/* Question dots */}
        <div className="flex gap-2 mt-4 justify-center">
          {questions.map((_, i) => (
            <button key={i} onClick={() => setCurrent(i)}
              className={`w-7 h-7 rounded-full text-xs font-bold transition-colors ${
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
      <div className="p-6 max-w-2xl mx-auto animate-fade-in">
        <div className="card text-center py-8">
          <div className="text-5xl mb-4">{isGood ? '🏆' : isOk ? '👍' : '💪'}</div>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">{isGood ? 'Excellent!' : isOk ? 'Good Job!' : 'Keep Going!'}</h1>
          <p className="text-slate-500 mb-6">{result.feedback}</p>

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-slate-50 rounded-xl p-4">
              <div className={`text-3xl font-bold ${isGood ? 'text-emerald-600' : isOk ? 'text-amber-600' : 'text-red-500'}`}>{pct.toFixed(0)}%</div>
              <div className="text-xs text-slate-400 mt-1">Score</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-4">
              <div className="text-3xl font-bold text-primary-600">+{result.points_earned}</div>
              <div className="text-xs text-slate-400 mt-1">Points Earned</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-4">
              <div className="text-3xl font-bold text-purple-600">{result.new_level}</div>
              <div className="text-xs text-slate-400 mt-1">Current Level</div>
            </div>
          </div>

          {/* Question breakdown */}
          <div className="text-left space-y-2 mb-6">
            <p className="text-sm font-semibold text-slate-700">Question Results</p>
            {questions.map((q, i) => {
              const qr = result.question_results[i];
              return (
                <div key={i} className={`flex items-start gap-3 p-3 rounded-xl ${qr?.is_correct ? 'bg-emerald-50' : 'bg-red-50'}`}>
                  {qr?.is_correct
                    ? <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                    : <XCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-700 truncate">{q.text}</p>
                    {!qr?.is_correct && qr?.explanation && (
                      <p className="text-xs text-slate-500 mt-1">{qr.explanation}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button onClick={() => { setPhase('config'); setResult(null); }} className="btn-secondary flex items-center gap-2 justify-center">
              <RotateCcw className="w-4 h-4" /> Try Again
            </button>
            <button onClick={() => navigate(`/learn/${topicId}`)} className="btn-primary flex items-center gap-2 justify-center">
              Back to Learning <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
