import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { topicsAPI } from '../api';
import { BookOpen, ChevronRight, Search, Layers } from 'lucide-react';

const SUBJECT_META = {
  'Mathematics': { icon: '📐', color: 'from-blue-500 to-cyan-500', bg: 'bg-blue-50', text: 'text-blue-700' },
  'Computer Science': { icon: '💻', color: 'from-purple-500 to-indigo-500', bg: 'bg-purple-50', text: 'text-purple-700' },
  'Physics': { icon: '⚛️', color: 'from-orange-500 to-red-500', bg: 'bg-orange-50', text: 'text-orange-700' },
  'Chemistry': { icon: '🧪', color: 'from-green-500 to-emerald-500', bg: 'bg-green-50', text: 'text-green-700' },
  'Biology': { icon: '🧬', color: 'from-rose-500 to-pink-500', bg: 'bg-rose-50', text: 'text-rose-700' },
};

const DEFAULT_META = { icon: '📚', color: 'from-slate-500 to-slate-600', bg: 'bg-slate-50', text: 'text-slate-700' };

export default function SubjectsPage() {
  const navigate = useNavigate();
  const [topics, setTopics] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selected, setSelected] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([topicsAPI.list(), topicsAPI.subjects()])
      .then(([t, s]) => {
        setTopics(t.data);
        setSubjects(s.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = topics.filter(t => {
    const matchSub = selected === 'all' || t.subject === selected;
    const matchSearch = !search || t.name.toLowerCase().includes(search.toLowerCase()) || t.subject.toLowerCase().includes(search.toLowerCase());
    return matchSub && matchSearch;
  });

  const grouped = filtered.reduce((acc, t) => {
    if (!acc[t.subject]) acc[t.subject] = [];
    acc[t.subject].push(t);
    return acc;
  }, {});

  if (loading) return (
    <div className="p-8 flex items-center justify-center min-h-96">
      <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Choose Your Subject</h1>
        <p className="text-slate-500 mt-1">Select a topic and your AI tutor will personalize it for you.</p>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text" placeholder="Search topics..." value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field pl-9"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setSelected('all')}
            className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors ${selected === 'all' ? 'bg-primary-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
            All
          </button>
          {subjects.map(s => {
            const meta = SUBJECT_META[s] || DEFAULT_META;
            return (
              <button key={s} onClick={() => setSelected(s)}
                className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors ${selected === s ? 'bg-primary-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
                {meta.icon} {s}
              </button>
            );
          })}
        </div>
      </div>

      {/* Topics by Subject */}
      {Object.entries(grouped).map(([subject, topicList]) => {
        const meta = SUBJECT_META[subject] || DEFAULT_META;
        return (
          <div key={subject}>
            <div className="flex items-center gap-3 mb-3">
              <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${meta.color} flex items-center justify-center text-white text-base`}>
                {meta.icon}
              </div>
              <h2 className="font-semibold text-slate-900">{subject}</h2>
              <span className="badge bg-slate-100 text-slate-500">{topicList.length} topics</span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {topicList.map(topic => (
                <button key={topic.id}
                  onClick={() => navigate(`/assessment/${topic.id}`)}
                  className="card text-left hover:shadow-md hover:border-primary-200 transition-all group">
                  <div className="flex items-start justify-between">
                    <div className={`w-10 h-10 rounded-xl ${meta.bg} flex items-center justify-center ${meta.text} text-lg mb-3`}>
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-primary-500 transition-colors mt-1" />
                  </div>
                  <h3 className="font-semibold text-slate-900 mb-1">{topic.name}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{topic.description}</p>
                  <div className="mt-3 text-xs font-medium text-primary-600 flex items-center gap-1">
                    <Layers className="w-3 h-3" /> Start Assessment
                  </div>
                </button>
              ))}
            </div>
          </div>
        );
      })}

      {filtered.length === 0 && (
        <div className="card text-center py-12 text-slate-400">
          <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>No topics match your search.</p>
        </div>
      )}
    </div>
  );
}
