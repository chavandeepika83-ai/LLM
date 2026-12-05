import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { assessmentAPI, topicsAPI } from '../api';
import { Brain, CheckCircle, XCircle, Loader, ChevronRight, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AssessmentPage() {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const [topic, setTopic] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [phase, setPhase] = useState('intro'); // intro | quiz | result
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    Promise.all([topicsAPI.get(topicId), assessmentAPI.questions(topicId)])
      .then(([t, q]) => { setTopic(t.data); setQuestions(q.data); })
      .catch(err => toast.error('Failed to load assessment'))
      .finally(() => setLoading(false));
  }, [topicId]);

  const handleAnswer = (qIdx, answerIdx) => {
    setAnswers(p => ({ ...p, [qIdx]: answerIdx }));
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length < questions.length) {
      toast.error('Please answer all questions');
      return;
    }
    setSubmitting(true);
    try {
      const res = await assessmentAPI.submit({
        topic_id: parseInt(topicId),
        assessment_type: 'initial',
        question_ids: questions.map(q => q.id),
        answers: questions.map((_, i) => answers[i] ?? 0)
      });
      setResult(res.data);
      setPhase('result');
    } catch {
      toast.error('Failed to submit assessment');
    } finally {
      setSubmitting(false);
    }
  };

  const LEVEL_META = {
    beginner: { color: 'text-emerald-600 bg-emerald-100', label: '🌱 Beginner', desc: 'We\'ll start with the foundations and build up step by step.' },
    intermediate: { color: 'text-amber-600 bg-amber-100', label: '⚡ Intermediate', desc: 'You have a good base. Time to deepen your understanding!' },
    advanced: { color: 'text-purple-600 bg-purple-100', label: '🚀 Advanced', desc: 'Impressive! Get ready for challenging concepts and complex problems.' },
  };

  if (loading) return (
    <div className="p-8 flex items-center justify-center min-h-96">
      <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (phase === 'intro') return (
    <div className="p-6 max-w-2xl mx-auto animate-fade-in">
      <div className="card text-center py-10">
        <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
          <Brain className="w-8 h-8 text-primary-600" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Initial Assessment</h1>
        <p className="text-slate-500 mb-2 text-lg font-medium">{topic?.name}</p>
        <p className="text-slate-400 text-sm mb-8 max-w-md mx-auto">
          Answer {questions.length} short questions so your AI tutor can understand your current level
          and personalize the entire learning experience just for you.
        </p>
        <div className="grid sm:grid-cols-3 gap-4 mb-8 text-left">
          {[
            { icon: '⏱️', title: `${questions.length} Questions`, desc: 'Short diagnostic quiz' },
            { icon: '🎯', title: 'Find Your Level', desc: 'Beginner, Intermediate, or Advanced' },
            { icon: '🤖', title: 'AI Adapts', desc: 'Learning tailored to your results' },
          ].map(item => (
            <div key={item.title} className="bg-slate-50 rounded-xl p-4 text-center">
              <div className="text-2xl mb-1">{item.icon}</div>
              <p className="text-sm font-semibold text-slate-900">{item.title}</p>
              <p className="text-xs text-slate-400">{item.desc}</p>
            </div>
          ))}
        </div>
        <button onClick={() => setPhase('quiz')} className="btn-primary flex items-center gap-2 mx-auto">
          Start Assessment <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  if (phase === 'quiz') return (
    <div className="p-6 max-w-2xl mx-auto animate-fade-in">
      {/* Progress */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-slate-500">Question {current + 1} of {questions.length}</span>
          <span className="text-sm font-medium text-primary-600">{Math.round(((current + 1) / questions.length) * 100)}%</span>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-primary-500 rounded-full progress-bar" style={{ width: `${((current + 1) / questions.length) * 100}%` }} />
        </div>
      </div>

      <div className="card">
        <div className="mb-1">
          <span className={`badge text-xs ${
            questions[current].difficulty === 'easy' ? 'bg-emerald-100 text-emerald-700' :
            questions[current].difficulty === 'medium' ? 'bg-amber-100 text-amber-700' :
            'bg-purple-100 text-purple-700'}`}>
            {questions[current].difficulty}
          </span>
        </div>
        <h2 className="text-lg font-semibold text-slate-900 mt-3 mb-5 leading-snug">
          {questions[current].text}
        </h2>
        <div className="space-y-3">
          {questions[current].options.map((opt, idx) => (
            <button key={idx}
              onClick={() => { handleAnswer(current, idx); if (current < questions.length - 1) setTimeout(() => setCurrent(p => p + 1), 300); }}
              className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all text-sm font-medium ${
                answers[current] === idx
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-slate-200 hover:border-primary-300 hover:bg-primary-50/50 text-slate-700'
              }`}>
              <span className="font-bold mr-2">{String.fromCharCode(65 + idx)}.</span>
              {opt}
            </button>
          ))}
        </div>

        <div className="flex gap-3 mt-6">
          {current > 0 && (
            <button onClick={() => setCurrent(p => p - 1)} className="btn-secondary">
              ← Back
            </button>
          )}
          {current < questions.length - 1 ? (
            <button onClick={() => setCurrent(p => p + 1)} disabled={answers[current] === undefined}
              className="btn-primary ml-auto flex items-center gap-2">
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={submitting || Object.keys(answers).length < questions.length}
              className="btn-primary ml-auto flex items-center gap-2">
              {submitting ? <><Loader className="w-4 h-4 animate-spin" /> Analyzing...</> : 'Submit Assessment'}
            </button>
          )}
        </div>
      </div>

      {/* Answer dots */}
      <div className="flex gap-2 mt-4 justify-center flex-wrap">
        {questions.map((_, i) => (
          <button key={i} onClick={() => setCurrent(i)}
            className={`w-7 h-7 rounded-full text-xs font-bold transition-colors ${
              i === current ? 'bg-primary-600 text-white' :
              answers[i] !== undefined ? 'bg-primary-200 text-primary-700' :
              'bg-slate-200 text-slate-500'
            }`}>{i + 1}</button>
        ))}
      </div>
    </div>
  );

  if (phase === 'result' && result) {
    const meta = LEVEL_META[result.determined_level] || LEVEL_META.beginner;
    return (
      <div className="p-6 max-w-2xl mx-auto animate-fade-in">
        <div className="card text-center py-8">
          <div className={`inline-flex items-center px-5 py-2.5 rounded-full font-semibold text-lg mb-5 ${meta.color}`}>
            {meta.label}
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Assessment Complete!</h1>
          <p className="text-slate-500 mb-6">{meta.desc}</p>

          <div className="grid sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-slate-50 rounded-xl p-4">
              <div className="text-3xl font-bold text-primary-600">{result.score.toFixed(0)}%</div>
              <div className="text-xs text-slate-400 mt-1">Score</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-4">
              <div className="text-3xl font-bold text-emerald-600">{result.correct_answers}</div>
              <div className="text-xs text-slate-400 mt-1">Correct of {result.total_questions}</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-4">
              <div className="text-3xl font-bold text-purple-600">{result.determined_level}</div>
              <div className="text-xs text-slate-400 mt-1">Your Level</div>
            </div>
          </div>

          {result.knowledge_gaps?.length > 0 && (
            <div className="text-left bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <span className="text-sm font-semibold text-amber-700">Areas to Focus On</span>
              </div>
              <ul className="space-y-1">
                {result.knowledge_gaps.map((gap, i) => (
                  <li key={i} className="text-sm text-amber-700 flex items-start gap-2">
                    <span className="mt-0.5">•</span> {gap}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button onClick={() => navigate(`/learn/${topicId}`)} className="btn-primary flex items-center gap-2 justify-center">
              Start Learning <ChevronRight className="w-4 h-4" />
            </button>
            <button onClick={() => navigate('/subjects')} className="btn-secondary">
              Choose Another Topic
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
