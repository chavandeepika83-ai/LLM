import React, { useEffect, useState } from 'react';
import { compareAPI, topicsAPI } from '../api';
import ReactMarkdown from 'react-markdown';
import { Users, Brain, BookOpen, Zap, Lightbulb, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ComparePage() {
  const navigate = useNavigate();
  const [topics, setTopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [compData, setCompData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [topicsLoading, setTopicsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('explanation'); // explanation | questions | approach

  useEffect(() => {
    topicsAPI.list().then(r => {
      setTopics(r.data);
      if (r.data.length > 0) setSelectedTopic(r.data[0]);
    }).finally(() => setTopicsLoading(false));
  }, []);

  const loadComparison = async (topic) => {
    setSelectedTopic(topic);
    setLoading(true);
    setCompData(null);
    try {
      const r = await compareAPI.compare(topic.id);
      setCompData(r.data);
    } catch {
      // handle error
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-primary-600" />
            Two-Student Comparison
          </h1>
          <p className="text-slate-500 mt-1">See how the same topic is taught differently to advanced vs. beginner learners.</p>
        </div>
      </div>

      {/* How it works callout */}
      <div className="bg-gradient-to-r from-primary-50 to-purple-50 border border-primary-200 rounded-2xl p-5">
        <div className="grid sm:grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl mb-1">📚</div>
            <p className="text-sm font-semibold text-slate-900">Same Topic</p>
            <p className="text-xs text-slate-500">Alex and Sam study the exact same subject</p>
          </div>
          <div>
            <div className="text-2xl mb-1">🤖</div>
            <p className="text-sm font-semibold text-slate-900">AI Adapts</p>
            <p className="text-xs text-slate-500">The AI understands each student's level</p>
          </div>
          <div>
            <div className="text-2xl mb-1">✨</div>
            <p className="text-sm font-semibold text-slate-900">Different Experiences</p>
            <p className="text-xs text-slate-500">Completely personalized explanations and questions</p>
          </div>
        </div>
      </div>

      {/* Topic selector */}
      <div>
        <p className="text-sm font-medium text-slate-700 mb-3">Choose a topic to compare:</p>
        {topicsLoading ? (
          <div className="flex gap-2">
            {[...Array(4)].map((_, i) => <div key={i} className="h-9 w-24 bg-slate-100 rounded-xl animate-pulse" />)}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {topics.map(t => (
              <button key={t.id} onClick={() => loadComparison(t)}
                className={`px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                  selectedTopic?.id === t.id ? 'bg-primary-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:border-primary-300 hover:text-primary-700'
                }`}>
                {t.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Load comparison */}
      {selectedTopic && !compData && !loading && (
        <div className="card text-center py-10">
          <Brain className="w-14 h-14 mx-auto mb-4 text-primary-200" />
          <h3 className="font-semibold text-slate-900 mb-2">Compare Learning Experiences</h3>
          <p className="text-slate-500 text-sm mb-6 max-w-sm mx-auto">
            See how Alex (Advanced) and Sam (Beginner) would experience <strong>{selectedTopic.name}</strong> differently.
          </p>
          <button onClick={() => loadComparison(selectedTopic)} className="btn-primary flex items-center gap-2 mx-auto">
            Generate Comparison <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {loading && (
        <div className="card py-16 flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500">AI is generating personalized experiences for both students...</p>
        </div>
      )}

      {compData && !loading && (
        <>
          {/* Student profiles */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Alex - Advanced */}
            <div className="rounded-2xl border-2 border-purple-300 overflow-hidden">
              <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-bold text-white">A</div>
                  <div>
                    <p className="font-bold text-white">{compData.advanced.name}</p>
                    <span className="text-purple-200 text-sm">🚀 {compData.advanced.level}</span>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {compData.advanced.characteristics.map(c => (
                    <span key={c} className="bg-white/20 text-white text-xs rounded-full px-2.5 py-1">{c}</span>
                  ))}
                </div>
              </div>
              <div className="bg-purple-50 p-1 text-center border-b border-purple-200">
                <p className="text-xs text-purple-600 font-medium">Approach: {compData.advanced.learning_approach}</p>
              </div>
              <div className="bg-white p-4 text-xs text-slate-500 border-b border-slate-100">
                <strong>Question Type:</strong> {compData.advanced.question_type} &nbsp;|&nbsp;
                <strong>Examples:</strong> {compData.advanced.example_style}
              </div>
            </div>

            {/* Sam - Beginner */}
            <div className="rounded-2xl border-2 border-emerald-300 overflow-hidden">
              <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-bold text-white">S</div>
                  <div>
                    <p className="font-bold text-white">{compData.beginner.name}</p>
                    <span className="text-emerald-200 text-sm">🌱 {compData.beginner.level}</span>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {compData.beginner.characteristics.map(c => (
                    <span key={c} className="bg-white/20 text-white text-xs rounded-full px-2.5 py-1">{c}</span>
                  ))}
                </div>
              </div>
              <div className="bg-emerald-50 p-1 text-center border-b border-emerald-200">
                <p className="text-xs text-emerald-600 font-medium">Approach: {compData.beginner.learning_approach}</p>
              </div>
              <div className="bg-white p-4 text-xs text-slate-500 border-b border-slate-100">
                <strong>Question Type:</strong> {compData.beginner.question_type} &nbsp;|&nbsp;
                <strong>Examples:</strong> {compData.beginner.example_style}
              </div>
            </div>
          </div>

          {/* Tab switcher */}
          <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
            {[
              { id: 'explanation', label: '📖 Explanations' },
              { id: 'questions', label: '❓ Questions' },
              { id: 'approach', label: '🎯 Next Steps' },
            ].map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  activeTab === t.id ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'
                }`}>
                {t.label}
              </button>
            ))}
          </div>

          {/* Tab content - Explanations */}
          {activeTab === 'explanation' && (
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card border-purple-200">
                <h3 className="font-semibold text-purple-700 mb-3 flex items-center gap-2">
                  <Brain className="w-4 h-4" /> Alex's Explanation (Advanced)
                </h3>
                <div className="prose text-sm max-w-none">
                  <ReactMarkdown>{compData.advanced.explanation}</ReactMarkdown>
                </div>
              </div>
              <div className="card border-emerald-200">
                <h3 className="font-semibold text-emerald-700 mb-3 flex items-center gap-2">
                  <Brain className="w-4 h-4" /> Sam's Explanation (Beginner)
                </h3>
                <div className="prose text-sm max-w-none">
                  <ReactMarkdown>{compData.beginner.explanation}</ReactMarkdown>
                </div>
              </div>
            </div>
          )}

          {/* Tab content - Questions */}
          {activeTab === 'questions' && (
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card border-purple-200">
                <h3 className="font-semibold text-purple-700 mb-3">🚀 Alex's Questions (Hard)</h3>
                <div className="space-y-4">
                  {compData.advanced.sample_questions.map((q, i) => (
                    <div key={i} className="bg-purple-50 border border-purple-200 rounded-xl p-4">
                      <p className="text-sm font-medium text-slate-900 mb-2">{q.text}</p>
                      <div className="space-y-1">
                        {q.options?.map((opt, j) => (
                          <p key={j} className={`text-xs px-2 py-1 rounded ${j === q.correct_answer ? 'bg-purple-200 text-purple-800 font-semibold' : 'text-slate-500'}`}>
                            {String.fromCharCode(65 + j)}. {opt}
                          </p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card border-emerald-200">
                <h3 className="font-semibold text-emerald-700 mb-3">🌱 Sam's Questions (Easy)</h3>
                <div className="space-y-4">
                  {compData.beginner.sample_questions.map((q, i) => (
                    <div key={i} className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                      <p className="text-sm font-medium text-slate-900 mb-2">{q.text}</p>
                      <div className="space-y-1">
                        {q.options?.map((opt, j) => (
                          <p key={j} className={`text-xs px-2 py-1 rounded ${j === q.correct_answer ? 'bg-emerald-200 text-emerald-800 font-semibold' : 'text-slate-500'}`}>
                            {String.fromCharCode(65 + j)}. {opt}
                          </p>
                        ))}
                      </div>
                      {q.hint && (
                        <div className="mt-2 flex items-start gap-1.5 text-xs text-amber-600 bg-amber-50 rounded-lg p-2">
                          <Lightbulb className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                          <span>Hint: {q.hint}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab content - Next Steps */}
          {activeTab === 'approach' && (
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card border-purple-200">
                <h3 className="font-semibold text-purple-700 mb-4">🚀 Alex's Next Steps</h3>
                <ul className="space-y-2">
                  {compData.advanced.next_steps.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                      <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">{i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="card border-emerald-200">
                <h3 className="font-semibold text-emerald-700 mb-4">🌱 Sam's Next Steps</h3>
                <ul className="space-y-2">
                  {compData.beginner.next_steps.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                      <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">{i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ul>
                <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                  <p className="text-xs font-semibold text-amber-700 mb-1">💡 Hints Available for Sam:</p>
                  <ul className="space-y-1">
                    {compData.beginner.hints.map((h, i) => (
                      <li key={i} className="text-xs text-amber-600">• {h}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
