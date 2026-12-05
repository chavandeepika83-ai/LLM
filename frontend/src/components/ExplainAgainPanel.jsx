import React, { useState } from 'react';
import { explainAPI } from '../api';
import ReactMarkdown from 'react-markdown';
import { RefreshCw, ThumbsUp, ThumbsDown, Loader, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

const MODES = [
  { id: 'simple',       label: 'Simple',       icon: '🌱', color: 'border-emerald-300 bg-emerald-50 text-emerald-700' },
  { id: 'real_life',    label: 'Real-Life',    icon: '🌍', color: 'border-blue-300 bg-blue-50 text-blue-700' },
  { id: 'analogy',      label: 'Analogy',      icon: '🔗', color: 'border-purple-300 bg-purple-50 text-purple-700' },
  { id: 'step_by_step', label: 'Step-by-Step', icon: '📋', color: 'border-amber-300 bg-amber-50 text-amber-700' },
  { id: 'visual',       label: 'Visual',       icon: '🎨', color: 'border-rose-300 bg-rose-50 text-rose-700' },
];

export default function ExplainAgainPanel({ topicId, sessionId, onClose }) {
  const [current, setCurrent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [modesUsed, setModesUsed] = useState([]);
  const [feedbackGiven, setFeedbackGiven] = useState(false);

  const requestMode = async (modeId) => {
    setLoading(true);
    setFeedbackGiven(false);
    try {
      const r = await explainAPI.again({
        topic_id: topicId,
        requested_mode: modeId,
        session_id: sessionId,
      });
      setCurrent(r.data);
      setModesUsed(r.data.modes_used || []);
    } catch {
      toast.error('Failed to get explanation');
    } finally {
      setLoading(false);
    }
  };

  const submitFeedback = async (helpful) => {
    setFeedbackGiven(true);
    try {
      await explainAPI.again({
        topic_id: topicId,
        session_id: sessionId,
        feedback_on_last: helpful,
        requested_mode: null,
      });
      if (!helpful) {
        toast("Let's try a different approach!", { icon: '🔄' });
        const unused = MODES.filter(m => !modesUsed.includes(m.id));
        if (unused.length > 0) {
          setTimeout(() => requestMode(unused[0].id), 500);
        }
      } else {
        toast.success("Great! Glad that helped!");
      }
    } catch {
      // silent
    }
  };

  const unusedModes = MODES.filter(m => !modesUsed.includes(m.id));
  const usedModes   = MODES.filter(m => modesUsed.includes(m.id));

  return (
    <div className="bg-white border-2 border-primary-200 rounded-2xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary-50 to-purple-50 px-5 py-4 border-b border-primary-100">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <span className="text-xl">🔄</span> Explain Again Differently
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {modesUsed.length} of {MODES.length} explanation modes used
            </p>
          </div>
          {onClose && (
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 text-lg font-bold">×</button>
          )}
        </div>

        {/* Mode selector */}
        <div className="mt-3 flex flex-wrap gap-2">
          {MODES.map(m => {
            const used = modesUsed.includes(m.id);
            const active = current?.mode === m.id;
            return (
              <button key={m.id}
                onClick={() => requestMode(m.id)}
                disabled={loading}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border-2 transition-all disabled:opacity-50 ${
                  active ? m.color + ' ring-2 ring-offset-1 ring-primary-400' :
                  used ? 'border-slate-200 bg-slate-50 text-slate-400' :
                  'border-slate-200 bg-white text-slate-600 hover:border-primary-300 hover:bg-primary-50'
                }`}>
                {m.icon} {m.label}
                {used && !active && <span className="text-slate-300">✓</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div className="p-5">
        {!current && !loading && (
          <div className="text-center py-8">
            <div className="text-4xl mb-3">🤔</div>
            <p className="text-slate-600 font-medium mb-2">Still confused?</p>
            <p className="text-slate-400 text-sm mb-5">Choose an explanation style above, or let AI pick the best one for you.</p>
            <button onClick={() => requestMode(null)}
              className="btn-primary flex items-center gap-2 mx-auto">
              <RefreshCw className="w-4 h-4" /> Get a Different Explanation
            </button>
          </div>
        )}

        {loading && (
          <div className="flex flex-col items-center py-8 gap-3">
            <Loader className="w-8 h-8 text-primary-500 animate-spin" />
            <p className="text-slate-500 text-sm">Generating a fresh explanation...</p>
          </div>
        )}

        {current && !loading && (
          <>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">{current.mode_icon}</span>
              <div>
                <span className="font-semibold text-slate-900">{current.mode_label}</span>
                <p className="text-xs text-slate-400">
                  {current.next_available_modes.length > 0
                    ? `${current.next_available_modes.length} more styles available`
                    : 'All explanation styles used! Cycling back.'}
                </p>
              </div>
            </div>

            <div className="prose text-sm max-w-none bg-slate-50 rounded-xl p-4 border border-slate-200 mb-4 max-h-80 overflow-y-auto">
              <ReactMarkdown>{current.explanation}</ReactMarkdown>
            </div>

            {/* Feedback */}
            {!feedbackGiven && (
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <p className="text-sm text-slate-600 flex-1">Was this explanation helpful?</p>
                <button onClick={() => submitFeedback(true)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200 text-sm font-medium transition-colors">
                  <ThumbsUp className="w-3.5 h-3.5" /> Yes
                </button>
                <button onClick={() => submitFeedback(false)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200 text-sm font-medium transition-colors">
                  <ThumbsDown className="w-3.5 h-3.5" /> Try another
                </button>
              </div>
            )}

            {feedbackGiven && (
              <div className="text-center p-3 bg-primary-50 rounded-xl border border-primary-200">
                <p className="text-sm text-primary-700">Thanks for the feedback! 
                  {current.next_available_modes.length > 0
                    ? ' Choose another style above for a fresh take!'
                    : ' You\'ve tried all styles — keep practicing!'}
                </p>
              </div>
            )}

            {/* Quick next mode button */}
            {current.next_available_modes.length > 0 && (
              <button onClick={() => requestMode(current.next_available_modes[0])}
                className="mt-3 w-full flex items-center justify-center gap-2 py-2 text-sm text-primary-600 hover:text-primary-700 font-medium border border-primary-200 hover:bg-primary-50 rounded-xl transition-colors">
                <RefreshCw className="w-3.5 h-3.5" />
                Try Next Style: {MODES.find(m => m.id === current.next_available_modes[0])?.icon} {MODES.find(m => m.id === current.next_available_modes[0])?.label}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
