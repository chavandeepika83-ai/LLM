import React, { useEffect, useState } from 'react';
import { dashboardAPI, topicsAPI } from '../api';
import {
  TrendingUp, Target, Award, BarChart2, BookOpen,
  Star, Trophy, Zap, ChevronUp, ChevronDown, Minus
} from 'lucide-react';
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  LineChart, Line, Legend
} from 'recharts';

const LEVEL_STEPS = { beginner: 0, intermediate: 1, advanced: 2 };
const LEVEL_COLOR = {
  beginner: { bg: 'bg-emerald-100', text: 'text-emerald-700', bar: '#10b981' },
  intermediate: { bg: 'bg-amber-100', text: 'text-amber-700', bar: '#f59e0b' },
  advanced: { bg: 'bg-purple-100', text: 'text-purple-700', bar: '#8b5cf6' },
};

export default function ProgressPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardAPI.stats().then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="p-8 flex items-center justify-center min-h-96">
      <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const stats = data?.stats || {};
  const topicProgress = data?.topic_progress || [];
  const quizHistory = data?.quiz_history || [];
  const achievements = data?.achievements || [];

  // Radar chart data
  const radarData = topicProgress.slice(0, 6).map(tp => ({
    topic: tp.topic_name.length > 10 ? tp.topic_name.substring(0, 10) + '…' : tp.topic_name,
    mastery: tp.mastery_score,
    fullMark: 100
  }));

  // Bar chart for scores by topic
  const scoreData = quizHistory.slice(-8).map(q => ({
    topic: q.topic?.substring(0, 12),
    score: q.score,
    points: q.points
  }));

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Learning Progress</h1>
        <p className="text-slate-500 mt-1">Track your mastery, scores, and achievements over time.</p>
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Overall Mastery', value: `${stats.overall_mastery?.toFixed(0) || 0}%`, icon: TrendingUp, color: 'text-primary-600 bg-primary-50' },
          { label: 'Topics Completed', value: stats.topics_completed || 0, icon: Target, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Total Points', value: stats.total_points || 0, icon: Star, color: 'text-amber-600 bg-amber-50' },
          { label: 'Badges Earned', value: stats.total_badges || 0, icon: Trophy, color: 'text-purple-600 bg-purple-50' },
        ].map(s => (
          <div key={s.label} className="card text-center">
            <div className={`w-10 h-10 rounded-xl ${s.color} flex items-center justify-center mx-auto mb-3`}>
              <s.icon className="w-5 h-5" />
            </div>
            <div className="text-2xl font-bold text-slate-900">{s.value}</div>
            <div className="text-xs text-slate-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Radar chart */}
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">Subject Mastery Map</h2>
          {radarData.length > 2 ? (
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="topic" tick={{ fontSize: 11 }} />
                <Radar name="Mastery" dataKey="mastery" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-56 flex items-center justify-center text-slate-400">
              <div className="text-center">
                <BarChart2 className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">Complete more topics to see your mastery map</p>
              </div>
            </div>
          )}
        </div>

        {/* Score history */}
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">Quiz Score History</h2>
          {scoreData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={scoreData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="topic" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [`${v}%`, 'Score']} />
                <Bar dataKey="score" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-56 flex items-center justify-center text-slate-400">
              <div className="text-center">
                <Zap className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">Take quizzes to see your score history</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Topic Progress Detail */}
      <div className="card">
        <h2 className="font-semibold text-slate-900 mb-5">Topic Progress Details</h2>
        {topicProgress.length > 0 ? (
          <div className="space-y-4">
            {topicProgress.map(tp => {
              const lc = LEVEL_COLOR[tp.current_level] || LEVEL_COLOR.beginner;
              const levelStep = LEVEL_STEPS[tp.current_level] || 0;
              return (
                <div key={tp.topic_id} className="border border-slate-200 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="font-semibold text-slate-900">{tp.topic_name}</span>
                      <span className="text-xs text-slate-400 ml-2">{tp.subject}</span>
                    </div>
                    <span className={`badge ${lc.bg} ${lc.text}`}>{tp.current_level}</span>
                  </div>

                  {/* Mastery bar */}
                  <div className="mb-3">
                    <div className="flex justify-between text-xs text-slate-500 mb-1">
                      <span>Mastery Score</span>
                      <span className="font-semibold">{tp.mastery_score?.toFixed(1)}%</span>
                    </div>
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full progress-bar" style={{ width: `${tp.mastery_score}%`, backgroundColor: lc.bar }} />
                    </div>
                  </div>

                  {/* Level progression */}
                  <div className="flex items-center gap-3 mb-3">
                    {['beginner', 'intermediate', 'advanced'].map((l, i) => (
                      <React.Fragment key={l}>
                        <div className={`flex items-center gap-1.5 ${i <= levelStep ? '' : 'opacity-30'}`}>
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                            i < levelStep ? 'bg-primary-600 text-white' :
                            i === levelStep ? `${lc.bg} ${lc.text}` : 'bg-slate-100 text-slate-400'
                          }`}>
                            {i < levelStep ? '✓' : i + 1}
                          </div>
                          <span className="text-xs text-slate-500 capitalize hidden sm:block">{l}</span>
                        </div>
                        {i < 2 && <div className={`flex-1 h-0.5 ${i < levelStep ? 'bg-primary-400' : 'bg-slate-200'}`} />}
                      </React.Fragment>
                    ))}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span>✅ {tp.total_correct} correct</span>
                    <span>📝 {tp.total_answered} answered</span>
                    {tp.correct_streak > 0 && <span>🔥 {tp.correct_streak} streak</span>}
                    {tp.is_completed && <span className="text-emerald-600 font-medium">✓ Completed</span>}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-10 text-slate-400">
            <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>Start learning topics to track your progress here.</p>
          </div>
        )}
      </div>

      {/* Achievements */}
      {achievements.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">🏆 Achievements</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {achievements.map(a => (
              <div key={a.id} className="flex items-center gap-3 p-4 bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-xl">
                <span className="text-3xl">{a.icon}</span>
                <div>
                  <p className="font-semibold text-slate-900 text-sm">{a.label}</p>
                  <p className="text-xs text-slate-400">{a.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
