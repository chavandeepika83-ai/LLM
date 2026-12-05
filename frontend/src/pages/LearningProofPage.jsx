import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { learningProofAPI, topicsAPI } from '../api';
import {
  TrendingUp, ChevronRight, CheckCircle, Loader, ArrowRight,
  BarChart2, AlertCircle, Award, FileText, RefreshCw
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, ReferenceLine, Legend
} from 'recharts';
import toast from 'react-hot-toast';

export default function LearningProofPage() {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const [topic, setTopic] = useState(null);
  const [phase, setPhase] = useState('menu'); // menu | pretest | posttest | retention | report
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => {
    topicsAPI.get(topicId).then(r => setTopic(r.data)).catch(() => toast.error('Topic not found'));
    fetchReport();
  }, [topicId]);

  const fetchReport = async () => {
    setReportLoading(true);
    try {
      const r = await learningProofAPI.report(topicId);
      setReport(r.data);
    } catch {
      // No report yet
    } finally {
      setReportLoading(false);
    }
  };

  const startTest = async (testType) => {
    setLoading(true);
    setTestResult(null);
    try {
      const r = await learningProofAPI.pretestQuestions(topicId);
      setQuestions(r.data);
      setAnswers({});
      setCurrent(0);
      setPhase(testType);
    } catch {
      toast.error('Failed to load test questions');
    } finally {
      setLoading(false);
    }
  };

  const submitTest = async () => {
    if (Object.keys(answers).length < questions.length) {
      toast.error('Please answer all questions');
      return;
    }
    setSubmitting(true);
    try {
      const r = await learningProofAPI.submitTest({
        topic_id: parseInt(topicId),
        test_type: phase,
        question_ids: questions.map(q => q.id),
        answers: questions.map((_, i) => answers[i] ?? 0),
      });
      setTestResult(r.data);
      await fetchReport();
    } catch {
      toast.error('Failed to submit test');
    } finally {
      setSubmitting(false);
    }
  };

  const STATUS_META = {
    significant_improvement: { label: '🚀 Significant Improvement!', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    moderate_improvement: { label: '📈 Moderate Improvement', color: 'text-blue-700 bg-blue-50 border-blue-200' },
    slight_improvement: { label: '📊 Slight Improvement', color: 'text-amber-700 bg-amber-50 border-amber-200' },
    needs_review: { label: '🔄 Review Recommended', color: 'text-orange-700 bg-orange-50 border-orange-200' },
    in_progress: { label: '⏳ Learning In Progress', color: 'text-slate-700 bg-slate-50 border-slate-200' },
  };

  if (phase === 'pretest' || phase === 'posttest' || phase === 'retention') {
    if (loading) return <div className="p-8 flex justify-center"><Loader className="w-10 h-10 text-primary-500 animate-spin" /></div>;

    if (testResult) return (
      <div className="p-6 max-w-2xl mx-auto animate-fade-in">
        <div className="card text-center py-8">
          <div className="text-5xl mb-3">
            {phase === 'pretest' ? '📋' : phase === 'posttest' ? '🏆' : '🧠'}
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">
            {phase === 'pretest' ? 'Pre-Test Complete!' : phase === 'posttest' ? 'Post-Test Complete!' : 'Retention Test Complete!'}
          </h1>
          <div className="grid grid-cols-3 gap-3 my-5">
            <div className="bg-slate-50 rounded-xl p-4">
              <div className="text-3xl font-bold text-primary-600">{testResult.score?.toFixed(0)}%</div>
              <div className="text-xs text-slate-400 mt-1">Score</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-4">
              <div className="text-3xl font-bold text-emerald-600">{testResult.correct}/{testResult.total}</div>
              <div className="text-xs text-slate-400 mt-1">Correct</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-4">
              <div className="text-3xl font-bold text-purple-600 capitalize">{testResult.level}</div>
              <div className="text-xs text-slate-400 mt-1">Level</div>
            </div>
          </div>
          <p className="text-slate-600 text-sm mb-6">{testResult.message}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {phase === 'pretest' && (
              <button onClick={() => navigate(`/learn/${topicId}`)} className="btn-primary flex items-center gap-2 justify-center">
                Start Learning <ArrowRight className="w-4 h-4" />
              </button>
            )}
            {phase === 'posttest' && (
              <button onClick={() => { setPhase('menu'); }} className="btn-primary flex items-center gap-2 justify-center">
                View Full Report <FileText className="w-4 h-4" />
              </button>
            )}
            <button onClick={() => setPhase('menu')} className="btn-secondary">Back to Menu</button>
          </div>
        </div>
      </div>
    );

    const q = questions[current];
    return (
      <div className="p-6 max-w-2xl mx-auto animate-fade-in">
        <div className="mb-4 flex items-center gap-3">
          <span className={`badge ${phase === 'pretest' ? 'bg-blue-100 text-blue-700' : phase === 'posttest' ? 'bg-emerald-100 text-emerald-700' : 'bg-purple-100 text-purple-700'}`}>
            {phase === 'pretest' ? '📋 Pre-Test' : phase === 'posttest' ? '✅ Post-Test' : '🧠 Retention Test'}
          </span>
          <span className="text-sm text-slate-500">{topic?.name}</span>
        </div>

        <div className="mb-4">
          <div className="flex justify-between text-sm text-slate-500 mb-1.5">
            <span>Question {current + 1} of {questions.length}</span>
            <span>{Math.round(((current + 1) / questions.length) * 100)}%</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all ${phase === 'pretest' ? 'bg-blue-500' : phase === 'posttest' ? 'bg-emerald-500' : 'bg-purple-500'}`}
              style={{ width: `${((current + 1) / questions.length) * 100}%` }} />
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold text-slate-900 mb-5">{q?.text}</h2>
          <div className="space-y-3 mb-5">
            {q?.options.map((opt, idx) => (
              <button key={idx} onClick={() => setAnswers(p => ({ ...p, [current]: idx }))}
                className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all text-sm font-medium ${
                  answers[current] === idx ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-200 hover:border-primary-300 text-slate-700'
                }`}>
                <span className="font-bold mr-2">{String.fromCharCode(65 + idx)}.</span> {opt}
              </button>
            ))}
          </div>
          <div className="flex gap-3">
            {current > 0 && <button onClick={() => setCurrent(p => p - 1)} className="btn-secondary">← Back</button>}
            {current < questions.length - 1 ? (
              <button onClick={() => setCurrent(p => p + 1)} disabled={answers[current] === undefined}
                className="btn-primary ml-auto">Next →</button>
            ) : (
              <button onClick={submitTest} disabled={submitting || Object.keys(answers).length < questions.length}
                className="btn-primary ml-auto flex items-center gap-2">
                {submitting ? <><Loader className="w-4 h-4 animate-spin" /> Submitting...</> : 'Submit Test'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Menu / Report view
  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Award className="w-6 h-6 text-primary-600" /> Learning Proof & Verification
        </h1>
        <p className="text-slate-500 mt-1">{topic?.name} · Measure actual knowledge improvement</p>
      </div>

      {/* Test action cards */}
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { type: 'pretest', icon: '📋', label: 'Pre-Test', desc: 'Take before learning to establish your baseline score.', color: 'border-blue-300 bg-blue-50', btnClass: 'bg-blue-600 hover:bg-blue-700 text-white', completed: report?.pretest_score != null },
          { type: 'posttest', icon: '✅', label: 'Post-Test', desc: 'Take after learning to measure your improvement.', color: 'border-emerald-300 bg-emerald-50', btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white', completed: report?.posttest_score != null },
          { type: 'retention', icon: '🧠', label: 'Retention Test', desc: 'Take after a break to verify long-term retention.', color: 'border-purple-300 bg-purple-50', btnClass: 'bg-purple-600 hover:bg-purple-700 text-white', completed: report?.retention_results?.length > 0 },
        ].map(t => (
          <div key={t.type} className={`card border-2 ${t.color}`}>
            <div className="text-3xl mb-3">{t.icon}</div>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-slate-900">{t.label}</h3>
              {t.completed && <CheckCircle className="w-4 h-4 text-emerald-500" />}
            </div>
            <p className="text-xs text-slate-500 mb-4">{t.desc}</p>
            <button onClick={() => startTest(t.type)} disabled={loading}
              className={`w-full py-2 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${t.btnClass}`}>
              {loading ? <Loader className="w-4 h-4 animate-spin" /> : (t.completed ? `Retake ${t.label}` : `Start ${t.label}`)}
            </button>
          </div>
        ))}
      </div>

      {/* Report */}
      {reportLoading && (
        <div className="card flex justify-center py-8">
          <Loader className="w-8 h-8 text-primary-500 animate-spin" />
        </div>
      )}

      {report && !reportLoading && (
        <div className="space-y-5">
          {/* Status + scores overview */}
          <div className="card">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-5">
              <div className="flex-1">
                <h2 className="font-bold text-slate-900 text-lg">📊 Learning Verification Report</h2>
                <p className="text-slate-400 text-sm">{report.topic} · {report.subject}</p>
              </div>
              {report.learning_status && (
                <span className={`badge text-sm px-3 py-1.5 border ${STATUS_META[report.learning_status]?.color}`}>
                  {STATUS_META[report.learning_status]?.label}
                </span>
              )}
            </div>

            {/* Score comparison */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
              {[
                { label: 'Pre-Test', value: report.pretest_score != null ? `${report.pretest_score?.toFixed(0)}%` : 'Not taken', color: 'text-blue-600' },
                { label: 'Post-Test', value: report.posttest_score != null ? `${report.posttest_score?.toFixed(0)}%` : 'Not taken', color: 'text-emerald-600' },
                { label: 'Improvement', value: report.improvement_pct != null ? `${report.improvement_pct >= 0 ? '+' : ''}${report.improvement_pct?.toFixed(0)}%` : 'N/A', color: report.improvement_pct >= 0 ? 'text-emerald-600' : 'text-red-500' },
                { label: 'Mastery', value: `${report.mastery_score?.toFixed(0)}%`, color: 'text-primary-600' },
              ].map(s => (
                <div key={s.label} className="bg-slate-50 rounded-xl p-4 text-center">
                  <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
                  <div className="text-xs text-slate-400 mt-1">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Quiz score chart */}
            {report.quiz_scores?.length > 1 && (
              <div>
                <p className="text-sm font-medium text-slate-700 mb-2">Quiz Score Trend</p>
                <ResponsiveContainer width="100%" height={160}>
                  <LineChart data={report.quiz_scores}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="level" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={v => [`${v}%`, 'Score']} />
                    <Line type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} />
                    {report.pretest_score != null && <ReferenceLine y={report.pretest_score} stroke="#3b82f6" strokeDasharray="4 4" label={{ value: 'Pre', fontSize: 10 }} />}
                    {report.posttest_score != null && <ReferenceLine y={report.posttest_score} stroke="#10b981" strokeDasharray="4 4" label={{ value: 'Post', fontSize: 10 }} />}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Concept mastery */}
          <div className="grid sm:grid-cols-2 gap-5">
            {report.concepts_mastered?.length > 0 && (
              <div className="card border-emerald-200">
                <h3 className="font-semibold text-emerald-700 mb-3 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" /> Concepts Mastered ({report.concepts_mastered.length})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {report.concepts_mastered.map(c => (
                    <span key={c} className="badge bg-emerald-50 text-emerald-700 border border-emerald-200">{c}</span>
                  ))}
                </div>
              </div>
            )}
            {report.concepts_needing_work?.length > 0 && (
              <div className="card border-amber-200">
                <h3 className="font-semibold text-amber-700 mb-3 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" /> Still Needs Practice ({report.concepts_needing_work.length})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {report.concepts_needing_work.map(c => (
                    <span key={c} className="badge bg-amber-50 text-amber-700 border border-amber-200">{c}</span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Level timeline */}
          {report.level_timeline?.length > 0 && (
            <div className="card">
              <h3 className="font-semibold text-slate-900 mb-4">Level Progression Timeline</h3>
              <div className="space-y-3">
                {report.level_timeline.map((lt, i) => (
                  <div key={i} className={`flex items-start gap-3 p-3 rounded-xl ${
                    lt.to > lt.from ? 'bg-emerald-50 border border-emerald-200' : 'bg-amber-50 border border-amber-200'
                  }`}>
                    <span className="text-xl">{lt.to > lt.from ? '⬆️' : '⬇️'}</span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {lt.from} → {lt.to}
                      </p>
                      <p className="text-xs text-slate-500">
                        Score: {lt.score?.toFixed(0)}% · {lt.date ? new Date(lt.date).toLocaleDateString() : ''}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-center gap-3 pb-4">
            <button onClick={() => navigate(`/learn/${topicId}`)} className="btn-primary flex items-center gap-2">
              Continue Learning <ArrowRight className="w-4 h-4" />
            </button>
            <button onClick={fetchReport} className="btn-secondary flex items-center gap-2">
              <RefreshCw className="w-4 h-4" /> Refresh Report
            </button>
          </div>
        </div>
      )}

      {!report && !reportLoading && (
        <div className="card text-center py-10 text-slate-400">
          <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium text-slate-600">No data yet</p>
          <p className="text-sm mt-1">Take a pre-test to start tracking your learning progress.</p>
        </div>
      )}
    </div>
  );
}
