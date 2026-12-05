import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { dashboardAPI } from '../api';
import {
  BookOpen, Target, Award, TrendingUp, Zap, Clock,
  ChevronRight, Star, Trophy, BarChart2, Brain, ArrowRight
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar
} from 'recharts';

const LEVEL_COLOR = {
  beginner: 'bg-emerald-100 text-emerald-700',
  intermediate: 'bg-amber-100 text-amber-700',
  advanced: 'bg-purple-100 text-purple-700',
};

const BADGE_ICONS = {
  fast_learner: '⚡', quiz_master: '🏆', perfect_score: '💯',
  week_streak: '🔥', first_quiz: '🌟', good_effort: '👍',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardAPI.stats().then(r => setData(r.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="p-8 flex items-center justify-center min-h-96">
      <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const stats = data?.stats || {};
  const quizHistory = data?.quiz_history || [];
  const topicProgress = data?.topic_progress || [];
  const achievements = data?.achievements || [];

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 animate-fade-in">
      {/* Welcome */}
      <div className="bg-gradient-to-br from-primary-600 to-purple-700 rounded-2xl p-6 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Welcome back, {user?.name?.split(' ')[0]}! 👋</h1>
            <p className="text-primary-100 mt-1">
              {stats.topics_started > 0
                ? `You've started ${stats.topics_started} topic${stats.topics_started > 1 ? 's' : ''} — keep going!`
                : 'Ready to start your learning journey?'}
            </p>
          </div>
          <Link to="/subjects" className="bg-white/20 hover:bg-white/30 text-white px-5 py-2.5 rounded-xl font-medium text-sm flex items-center gap-2 transition-colors whitespace-nowrap">
            Continue Learning <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Points bar */}
        <div className="mt-5 bg-white/10 rounded-xl p-3 flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-300" />
            <span className="font-bold">{stats.total_points || 0}</span>
            <span className="text-primary-200 text-sm">points</span>
          </div>
          <div className="h-4 w-px bg-white/30" />
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-300" />
            <span className="font-bold">{stats.total_badges || 0}</span>
            <span className="text-primary-200 text-sm">badges</span>
          </div>
          <div className="h-4 w-px bg-white/30" />
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-emerald-300" />
            <span className="font-bold">{stats.average_quiz_score?.toFixed(0) || 0}%</span>
            <span className="text-primary-200 text-sm">avg score</span>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Topics Started', value: stats.topics_started || 0, icon: BookOpen, color: 'text-blue-600 bg-blue-50' },
          { label: 'Topics Mastered', value: stats.topics_completed || 0, icon: Target, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Quizzes Taken', value: stats.total_quiz_attempts || 0, icon: Zap, color: 'text-amber-600 bg-amber-50' },
          { label: 'Overall Mastery', value: `${stats.overall_mastery?.toFixed(0) || 0}%`, icon: TrendingUp, color: 'text-purple-600 bg-purple-50' },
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

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Quiz Score Chart */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900">Quiz Performance</h2>
            <span className="text-xs text-slate-400">Recent attempts</span>
          </div>
          {quizHistory.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={quizHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="topic" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [`${v}%`, 'Score']} />
                <Line type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center">
              <div className="text-center text-slate-400">
                <BarChart2 className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">Complete a quiz to see your progress chart</p>
              </div>
            </div>
          )}
        </div>

        {/* Achievements */}
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">Achievements</h2>
          {achievements.length > 0 ? (
            <div className="space-y-3">
              {achievements.map(a => (
                <div key={a.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50">
                  <span className="text-2xl">{a.icon}</span>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{a.label}</p>
                    <p className="text-xs text-slate-400">{a.description}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-slate-400">
              <Award className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Complete quizzes to earn badges!</p>
            </div>
          )}
        </div>
      </div>

      {/* Topic Progress */}
      {topicProgress.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-slate-900">Your Topics</h2>
            <Link to="/subjects" className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1">
              View All <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-4">
            {topicProgress.slice(0, 5).map(tp => (
              <div key={tp.topic_id} className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900">{tp.topic_name}</span>
                      <span className={`badge ${LEVEL_COLOR[tp.current_level] || 'bg-slate-100 text-slate-600'}`}>
                        {tp.current_level}
                      </span>
                    </div>
                    <span className="text-sm font-semibold text-slate-700">{tp.mastery_score?.toFixed(0)}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary-500 to-purple-500 rounded-full progress-bar"
                      style={{ width: `${tp.mastery_score}%` }}
                    />
                  </div>
                </div>
                <button
                  onClick={() => navigate(`/learn/${tp.topic_id}`)}
                  className="btn-secondary text-xs py-1.5 px-3 whitespace-nowrap"
                >
                  Continue
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {topicProgress.length === 0 && (
        <div className="card text-center py-12">
          <Brain className="w-14 h-14 mx-auto mb-4 text-primary-200" />
          <h3 className="font-semibold text-slate-900 mb-2">Start Your Learning Journey</h3>
          <p className="text-slate-500 text-sm mb-6 max-w-xs mx-auto">
            Choose a subject and topic to begin your personalized AI-powered learning experience.
          </p>
          <Link to="/subjects" className="btn-primary inline-flex items-center gap-2">
            Browse Subjects <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </div>
  );
}
