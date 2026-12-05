import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { progressionAPI, topicsAPI } from '../api';
import {
  TrendingUp, ArrowRight, ChevronRight, Loader,
  CheckCircle, Lock, Unlock, BarChart2, Award
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area
} from 'recharts';

const LEVELS = ['beginner', 'intermediate', 'advanced'];
const LEVEL_COLOR = {
  beginner: { bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-300', bar: '#10b981', dot: 'bg-emerald-500' },
  intermediate: { bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-300', bar: '#f59e0b', dot: 'bg-amber-500' },
  advanced: { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-300', bar: '#8b5cf6', dot: 'bg-purple-500' },
  not_started: { bg: 'bg-slate-100', text: 'text-slate-500', border: 'border-slate-200', bar: '#94a3b8', dot: 'bg-slate-400' },
};

export default function ProgressionPage() {
  const { topicId } = useParams(); // optional — if present, show single topic detail
  const navigate = useNavigate();
  const [allProgress, setAllProgress] = useState([]);
  const [topicHistory, setTopicHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTopic, setSelectedTopic] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const r = await progressionAPI.allTopics();
        setAllProgress(r.data);
        // If topicId provided, also load specific history
        if (topicId) {
          const h = await progressionAPI.levelHistory(topicId);
          setTopicHistory(h.data);
          setSelectedTopic(r.data.find(p => p.topic_id === parseInt(topicId)));
        }
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [topicId]);

  const loadTopicHistory = async (tid) => {
    try {
      const h = await progressionAPI.levelHistory(tid);
      setTopicHistory(h.data);
      setSelectedTopic(allProgress.find(p => p.topic_id === tid));
    } catch {
      // silent
    }
  };

  if (loading) return (
    <div className="p-8 flex items-center justify-center min-h-96">
      <Loader className="w-10 h-10 text-primary-500 animate-spin" />
    </div>
  );

  // Group by subject
  const bySubject = allProgress.reduce((acc, p) => {
    if (!acc[p.subject]) acc[p.subject] = [];
    acc[p.subject].push(p);
    return acc;
  }, {});

  // Chart data for overall progress
  const chartData = allProgress.map(p => ({
    name: p.topic_name.substring(0, 10),
    mastery: p.mastery_score,
    level: LEVELS.indexOf(p.current_level)
  }));

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-primary-600" /> Dynamic Level Progression
        </h1>
        <p className="text-slate-500 mt-1">Track your learning journey — beginner to advanced.</p>
      </div>

      {/* How progression works */}
      <div className="bg-gradient-to-r from-primary-50 to-purple-50 border border-primary-200 rounded-2xl p-5">
        <h3 className="font-semibold text-slate-900 mb-3">🔄 How You Progress</h3>
        <div className="grid sm:grid-cols-3 gap-4 text-sm">
          <div className="flex items-start gap-2">
            <span className="text-xl">🌱</span>
            <div>
              <p className="font-semibold text-emerald-700">Beginner → Intermediate</p>
              <p className="text-slate-500 text-xs">Score ≥80% in 3 consecutive quizzes OR mastery ≥88%</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-xl">⚡</span>
            <div>
              <p className="font-semibold text-amber-700">Intermediate → Advanced</p>
              <p className="text-slate-500 text-xs">Same criteria — consistent strong performance</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-xl">📉</span>
            <div>
              <p className="font-semibold text-orange-700">Level Reduction</p>
              <p className="text-slate-500 text-xs">3 consecutive weak scores {`(<50%)`} AND mastery below 40%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Overview chart */}
      {chartData.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">Mastery Scores Across Topics</h2>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="masteryGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip formatter={v => [`${v}%`, 'Mastery']} />
              <Area type="monotone" dataKey="mastery" stroke="#6366f1" fill="url(#masteryGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Topic list by subject */}
        <div className="space-y-5">
          {Object.entries(bySubject).map(([subject, topics]) => (
            <div key={subject}>
              <h2 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <span className="text-sm">{subject}</span>
                <span className="badge bg-slate-100 text-slate-500">{topics.length}</span>
              </h2>
              <div className="space-y-3">
                {topics.map(tp => {
                  const lc = LEVEL_COLOR[tp.current_level] || LEVEL_COLOR.not_started;
                  const levelIdx = LEVELS.indexOf(tp.current_level);
                  const pctToNext = tp.current_level === 'advanced' ? 100 :
                    Math.min(100, (tp.mastery_score / 75) * 100);
                  const isSelected = selectedTopic?.topic_id === tp.topic_id;

                  return (
                    <button key={tp.topic_id}
                      onClick={() => loadTopicHistory(tp.topic_id)}
                      className={`w-full text-left card hover:shadow-md transition-all ${isSelected ? 'border-primary-400 ring-2 ring-primary-200' : ''}`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-slate-900 text-sm">{tp.topic_name}</span>
                        <span className={`badge ${lc.bg} ${lc.text}`}>{tp.current_level}</span>
                      </div>

                      {/* Level dots */}
                      <div className="flex items-center gap-2 mb-2">
                        {LEVELS.map((l, i) => (
                          <React.Fragment key={l}>
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                              i < levelIdx ? 'bg-primary-500 text-white' :
                              i === levelIdx ? `${lc.bg} ${lc.text} ring-2 ring-offset-1 ring-current` :
                              'bg-slate-100 text-slate-400'
                            }`}>
                              {i < levelIdx ? '✓' : i + 1}
                            </div>
                            {i < 2 && <div className={`flex-1 h-0.5 ${i < levelIdx ? 'bg-primary-400' : 'bg-slate-200'}`} />}
                          </React.Fragment>
                        ))}
                      </div>

                      {/* Mastery bar */}
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all"
                          style={{ width: `${tp.mastery_score}%`, backgroundColor: lc.bar }} />
                      </div>
                      <div className="flex justify-between text-xs text-slate-400 mt-1">
                        <span>{tp.mastery_score?.toFixed(0)}% mastery</span>
                        {tp.times_level_changed > 0 && <span>🔄 {tp.times_level_changed} level changes</span>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {allProgress.length === 0 && (
            <div className="card text-center py-10 text-slate-400">
              <BarChart2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>Start learning topics to see your progression here.</p>
            </div>
          )}
        </div>

        {/* Topic detail — level history */}
        <div>
          {topicHistory ? (
            <div className="card sticky top-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold text-slate-900">{topicHistory.topic}</h3>
                  <p className="text-xs text-slate-400">{topicHistory.subject}</p>
                </div>
                <span className={`badge ${LEVEL_COLOR[topicHistory.current_level]?.bg} ${LEVEL_COLOR[topicHistory.current_level]?.text}`}>
                  {topicHistory.current_level}
                </span>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="text-center bg-slate-50 rounded-xl p-2">
                  <div className="font-bold text-primary-600">{topicHistory.mastery_score?.toFixed(0)}%</div>
                  <div className="text-xs text-slate-400">Mastery</div>
                </div>
                <div className="text-center bg-slate-50 rounded-xl p-2">
                  <div className="font-bold text-amber-600">{topicHistory.correct_streak}</div>
                  <div className="text-xs text-slate-400">🔥 Streak</div>
                </div>
                <div className="text-center bg-slate-50 rounded-xl p-2">
                  <div className="font-bold text-slate-700">{topicHistory.times_level_changed}</div>
                  <div className="text-xs text-slate-400">Level Changes</div>
                </div>
              </div>

              {/* Promotion requirements */}
              {topicHistory.current_level !== 'advanced' && (
                <div className="mb-4 bg-primary-50 border border-primary-200 rounded-xl p-3">
                  <p className="text-xs font-semibold text-primary-700 mb-1">📈 To reach next level:</p>
                  <div className="text-xs text-primary-600 space-y-0.5">
                    <p>• Score ≥80% for {Math.max(0, 3 - topicHistory.correct_streak)} more quiz(zes)</p>
                    <p>• OR achieve ≥88% mastery (currently {topicHistory.mastery_score?.toFixed(0)}%)</p>
                  </div>
                </div>
              )}

              {/* History timeline */}
              <h4 className="font-semibold text-slate-700 text-sm mb-3">Level Change History</h4>
              {topicHistory.history?.length > 0 ? (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {topicHistory.history.map((h, i) => (
                    <div key={i} className={`flex items-start gap-2.5 p-2.5 rounded-xl ${
                      h.is_promotion ? 'bg-emerald-50 border border-emerald-100' : 'bg-amber-50 border border-amber-100'
                    }`}>
                      <span className="text-base">{h.is_promotion ? '🚀' : '📉'}</span>
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          {h.from_level} → {h.to_level}
                        </p>
                        <p className="text-xs text-slate-400">
                          Score: {h.score?.toFixed(0)}% · {h.date ? new Date(h.date).toLocaleDateString() : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400 text-center py-4">No level changes recorded yet. Keep quizzing!</p>
              )}

              <button onClick={() => navigate(`/learn/${topicHistory.topic_id || topicId}`)}
                className="btn-primary w-full mt-4 flex items-center justify-center gap-2 text-sm">
                Continue Learning <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="card text-center py-10 text-slate-400 sticky top-6">
              <TrendingUp className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Select a topic from the left to see its level history.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
