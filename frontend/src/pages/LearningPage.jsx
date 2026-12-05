import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { topicsAPI, chatAPI, progressionAPI } from '../api';
import ReactMarkdown from 'react-markdown';
import {
  Brain, Send, Loader, BookOpen, MessageCircle, Zap,
  ChevronRight, Lightbulb, RefreshCw, TrendingUp, AlertTriangle, Award
} from 'lucide-react';
import toast from 'react-hot-toast';
import ExplainAgainPanel from '../components/ExplainAgainPanel';

const LEVEL_COLOR = {
  beginner: 'bg-emerald-100 text-emerald-700',
  intermediate: 'bg-amber-100 text-amber-700',
  advanced: 'bg-purple-100 text-purple-700',
};

export default function LearningPage() {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const [topic, setTopic] = useState(null);
  const [progress, setProgress] = useState(null);
  const [explanation, setExplanation] = useState('');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [tab, setTab] = useState('learn'); // learn | chat
  const [expLoading, setExpLoading] = useState(false);
  const [showExplainAgain, setShowExplainAgain] = useState(false);
  const [adaptiveProfile, setAdaptiveProfile] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const init = async () => {
      try {
        const [t, p, s] = await Promise.all([
          topicsAPI.get(topicId),
          topicsAPI.progress(topicId),
          chatAPI.startSession(topicId)
        ]);
        setTopic(t.data);
        setProgress(p.data);
        setSessionId(s.data.session_id);
        loadExplanation();
        // Load adaptive profile for Feature 1
        progressionAPI.adaptiveProfile(topicId).then(r => setAdaptiveProfile(r.data)).catch(() => {});
      } catch (err) {
        toast.error('Failed to load topic');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [topicId]);

  const loadExplanation = async () => {
    setExpLoading(true);
    try {
      const r = await chatAPI.explanation(topicId);
      setExplanation(r.data.explanation);
    } catch {
      setExplanation('Loading explanation...');
    } finally {
      setExpLoading(false);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (msg) => {
    const text = msg || input.trim();
    if (!text || sending) return;
    setInput('');
    setSending(true);

    const userMsg = { role: 'user', content: text, id: Date.now() };
    setMessages(p => [...p, userMsg]);

    try {
      const r = await chatAPI.message({
        topic_id: parseInt(topicId),
        message: text,
        session_id: sessionId
      });
      setMessages(p => [...p, {
        role: 'assistant', content: r.data.response,
        suggestions: r.data.suggested_questions, id: Date.now() + 1
      }]);
    } catch {
      toast.error('Failed to get response');
      setMessages(p => p.slice(0, -1));
    } finally {
      setSending(false);
    }
  };

  if (loading) return (
    <div className="p-8 flex items-center justify-center min-h-96">
      <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const level = progress?.current_level || 'beginner';

  return (
    <div className="flex flex-col h-[calc(100vh-0px)] lg:h-screen">
      {/* Top bar */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-slate-900">{topic?.name}</h1>
              <span className={`badge ${LEVEL_COLOR[level]}`}>{level}</span>
            </div>
            <p className="text-xs text-slate-400">{topic?.subject}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(`/quiz/${topicId}`)} className="btn-secondary text-sm py-2 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5" /> Take Quiz
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-slate-200 px-6 flex gap-1 flex-shrink-0">
        {[
          { id: 'learn', icon: BookOpen, label: 'Learn' },
          { id: 'chat', icon: MessageCircle, label: 'Ask AI Tutor' },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              tab === t.id ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}>
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {tab === 'learn' && (
          <div className="h-full overflow-y-auto p-6">
            <div className="max-w-3xl mx-auto space-y-6">
              {/* Level-specific banner */}
              <div className={`rounded-xl p-4 ${
                level === 'beginner' ? 'bg-emerald-50 border border-emerald-200' :
                level === 'intermediate' ? 'bg-amber-50 border border-amber-200' :
                'bg-purple-50 border border-purple-200'}`}>
                <div className="flex items-start gap-3">
                  <Lightbulb className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                    level === 'beginner' ? 'text-emerald-600' :
                    level === 'intermediate' ? 'text-amber-600' : 'text-purple-600'}`} />
                  <div>
                    <p className={`text-sm font-semibold ${
                      level === 'beginner' ? 'text-emerald-800' :
                      level === 'intermediate' ? 'text-amber-800' : 'text-purple-800'}`}>
                      {level === 'beginner' ? '🌱 Beginner Mode — Step by Step' :
                       level === 'intermediate' ? '⚡ Intermediate Mode — Building Deeper Understanding' :
                       '🚀 Advanced Mode — Deep Dive Analysis'}
                    </p>
                    <p className={`text-xs mt-0.5 ${
                      level === 'beginner' ? 'text-emerald-600' :
                      level === 'intermediate' ? 'text-amber-600' : 'text-purple-600'}`}>
                      {level === 'beginner' ? 'Explanations use simple language, analogies, and step-by-step breakdowns.' :
                       level === 'intermediate' ? 'Concepts connected to applications with worked examples.' :
                       'Rigorous analysis, complex examples, and critical thinking challenges.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Explanation */}
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                    <Brain className="w-5 h-5 text-primary-600" />
                    AI Explanation — {topic?.name}
                  </h2>
                  <button onClick={loadExplanation} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors">
                    <RefreshCw className={`w-4 h-4 ${expLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>
                {expLoading ? (
                  <div className="space-y-2">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="h-4 bg-slate-100 rounded animate-pulse" style={{ width: `${80 - i * 10}%` }} />
                    ))}
                  </div>
                ) : (
                  <div className="prose text-sm max-w-none">
                    <ReactMarkdown>{explanation}</ReactMarkdown>
                  </div>
                )}
              </div>

              {/* Feature 2: Explain Again Differently button */}
              <div className="flex items-center justify-between p-4 bg-gradient-to-r from-rose-50 to-orange-50 border-2 border-dashed border-rose-300 rounded-xl">
                <div>
                  <p className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                    🤔 Still confused about this concept?
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Get a completely different explanation — simple, analogy, visual, step-by-step, or real-life.
                  </p>
                </div>
                <button onClick={() => setShowExplainAgain(p => !p)}
                  className="ml-4 flex-shrink-0 bg-rose-500 hover:bg-rose-600 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors flex items-center gap-2">
                  <RefreshCw className="w-4 h-4" />
                  {showExplainAgain ? 'Hide' : "I Didn't Understand"}
                </button>
              </div>

              {/* Feature 2 Panel */}
              {showExplainAgain && (
                <ExplainAgainPanel
                  topicId={parseInt(topicId)}
                  sessionId={sessionId}
                  onClose={() => setShowExplainAgain(false)}
                />
              )}

              {/* Feature 1: Adaptive Profile widget */}
              {adaptiveProfile && (
                <div className="card border border-slate-200 bg-slate-50">
                  <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2 text-sm">
                    <TrendingUp className="w-4 h-4 text-primary-600" />
                    Your Adaptive Learning Profile
                  </h3>
                  <div className="grid grid-cols-3 gap-3 mb-3">
                    <div className="text-center bg-white rounded-xl p-3 border border-slate-200">
                      <div className="text-lg font-bold text-primary-600">{adaptiveProfile.mastery_score?.toFixed(0)}%</div>
                      <div className="text-xs text-slate-400">Mastery</div>
                    </div>
                    <div className="text-center bg-white rounded-xl p-3 border border-slate-200">
                      <div className="text-lg font-bold text-amber-600">{adaptiveProfile.correct_streak}</div>
                      <div className="text-xs text-slate-400">🔥 Streak</div>
                    </div>
                    <div className="text-center bg-white rounded-xl p-3 border border-slate-200">
                      <div className="text-lg font-bold text-slate-700">{adaptiveProfile.promotion_needed_streak}</div>
                      <div className="text-xs text-slate-400">To level up</div>
                    </div>
                  </div>
                  {adaptiveProfile.weak_concepts?.length > 0 && (
                    <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-amber-700">Focus Areas:</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {adaptiveProfile.weak_concepts.slice(0,4).map(c => (
                            <span key={c} className="badge bg-amber-100 text-amber-700 text-xs">{c}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Quick actions */}
              <div className="grid sm:grid-cols-3 gap-4">
                <button onClick={() => setTab('chat')}
                  className="card flex items-center gap-3 hover:shadow-md transition-shadow text-left border-dashed border-2 border-primary-200 hover:border-primary-400">
                  <div className="w-9 h-9 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <MessageCircle className="w-4 h-4 text-primary-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900 text-sm">Ask AI Tutor</p>
                    <p className="text-xs text-slate-400">Chat about this topic</p>
                  </div>
                </button>
                <button onClick={() => navigate(`/smart-quiz/${topicId}`)}
                  className="card flex items-center gap-3 hover:shadow-md transition-shadow text-left border-dashed border-2 border-amber-200 hover:border-amber-400">
                  <div className="w-9 h-9 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Zap className="w-9 h-4 text-amber-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900 text-sm">Smart Quiz</p>
                    <p className="text-xs text-slate-400">Adaptive questions</p>
                  </div>
                </button>
                <button onClick={() => navigate(`/proof/${topicId}`)}
                  className="card flex items-center gap-3 hover:shadow-md transition-shadow text-left border-dashed border-2 border-emerald-200 hover:border-emerald-400">
                  <div className="w-9 h-9 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Award className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900 text-sm">Verify Learning</p>
                    <p className="text-xs text-slate-400">Pre/post test</p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'chat' && (
          <div className="h-full flex flex-col">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 && (
                <div className="max-w-2xl mx-auto">
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <Brain className="w-8 h-8 text-primary-600" />
                    </div>
                    <h3 className="font-semibold text-slate-900 mb-2">Your AI Tutor is Ready!</h3>
                    <p className="text-slate-500 text-sm mb-6">
                      Ask anything about <strong>{topic?.name}</strong>. I'll explain it at your <strong>{level}</strong> level.
                    </p>
                    <div className="grid sm:grid-cols-2 gap-2 text-left">
                      {[
                        `Explain ${topic?.name} in simple terms`,
                        `Give me an example of ${topic?.name}`,
                        `What are the key concepts I should know?`,
                        `I'm confused. Can you help?`
                      ].map(q => (
                        <button key={q} onClick={() => sendMessage(q)}
                          className="px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-primary-50 border border-slate-200 hover:border-primary-200 text-sm text-slate-600 hover:text-primary-700 transition-all text-left">
                          "{q}"
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {messages.map(msg => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {msg.role === 'assistant' && (
                    <div className="w-7 h-7 rounded-full bg-primary-600 flex items-center justify-center mr-2 flex-shrink-0 mt-1">
                      <Brain className="w-3.5 h-3.5 text-white" />
                    </div>
                  )}
                  <div className="max-w-2xl">
                    <div className={msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'}>
                      {msg.role === 'assistant' ? (
                        <div className="prose text-sm max-w-none">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      ) : (
                        <span className="text-sm">{msg.content}</span>
                      )}
                    </div>
                    {msg.suggestions?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {msg.suggestions.map(s => (
                          <button key={s} onClick={() => sendMessage(s)}
                            className="text-xs bg-slate-100 hover:bg-primary-100 text-slate-600 hover:text-primary-700 px-3 py-1.5 rounded-full transition-colors border border-slate-200 hover:border-primary-200">
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex items-start gap-2">
                  <div className="w-7 h-7 rounded-full bg-primary-600 flex items-center justify-center flex-shrink-0">
                    <Brain className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div className="chat-bubble-ai">
                    <div className="flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="border-t border-slate-200 bg-white p-4">
              <div className="max-w-2xl mx-auto flex gap-3">
                <input
                  type="text" value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                  placeholder={`Ask anything about ${topic?.name}...`}
                  className="input-field flex-1"
                  disabled={sending}
                />
                <button onClick={() => sendMessage()} disabled={!input.trim() || sending}
                  className="btn-primary px-4 flex items-center gap-2 flex-shrink-0">
                  {sending ? <Loader className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
