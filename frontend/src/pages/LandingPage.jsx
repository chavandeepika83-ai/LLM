import React from 'react';
import { Link } from 'react-router-dom';
import { Brain, Zap, Target, Users, BarChart2, MessageCircle, ArrowRight, CheckCircle, Star } from 'lucide-react';

const features = [
  { icon: Brain, title: 'AI-Powered Personalization', desc: 'Every student gets a unique learning path based on their knowledge level and performance.', color: 'bg-purple-100 text-purple-600' },
  { icon: Zap, title: 'Adaptive Difficulty', desc: 'Questions automatically adjust — harder when you excel, simpler when you struggle.', color: 'bg-amber-100 text-amber-600' },
  { icon: Target, title: 'Knowledge Assessment', desc: 'Accurate diagnostic tests identify your starting level and track your mastery over time.', color: 'bg-blue-100 text-blue-600' },
  { icon: MessageCircle, title: 'AI Tutor Chatbot', desc: 'Ask anything, anytime. Your personal AI tutor explains concepts at your exact level.', color: 'bg-emerald-100 text-emerald-600' },
  { icon: BarChart2, title: 'Learning Analytics', desc: 'Visualize your progress with detailed charts, mastery scores, and performance trends.', color: 'bg-rose-100 text-rose-600' },
  { icon: Users, title: 'Two-Student Comparison', desc: 'See live how the same topic is taught differently to advanced and beginner learners.', color: 'bg-indigo-100 text-indigo-600' },
];

const stats = [
  { value: '6+', label: 'Subjects' },
  { value: '3', label: 'Difficulty Levels' },
  { value: '100%', label: 'Personalized' },
  { value: 'AI', label: 'Powered' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center">
              <Brain className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-slate-900">AI Tutor</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900 px-4 py-2 rounded-lg hover:bg-slate-50 transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="btn-primary text-sm py-2 px-4">
              Get Started Free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-4 bg-gradient-to-br from-slate-50 via-primary-50 to-purple-50">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-primary-100 text-primary-700 rounded-full px-4 py-1.5 text-sm font-medium mb-6">
            <Zap className="w-3.5 h-3.5" />
            Powered by AI — Personalized for Every Learner
          </div>
          <h1 className="text-5xl sm:text-6xl font-extrabold text-slate-900 leading-tight mb-6">
            Your Personal AI Tutor,{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-purple-600">
              Tailored Just for You
            </span>
          </h1>
          <p className="text-xl text-slate-600 leading-relaxed mb-10 max-w-2xl mx-auto">
            Two students, same topic — completely different learning experiences. 
            Our AI understands your level and adapts every explanation, question, and hint accordingly.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="btn-primary flex items-center justify-center gap-2 text-base py-3 px-8">
              Start Learning Free <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/login" className="btn-secondary flex items-center justify-center gap-2 text-base py-3 px-8">
              Demo: alex@demo.com / demo123
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-14 border-b border-slate-100">
        <div className="max-w-4xl mx-auto px-4 grid grid-cols-2 sm:grid-cols-4 gap-8">
          {stats.map(s => (
            <div key={s.label} className="text-center">
              <div className="text-3xl font-extrabold text-primary-600">{s.value}</div>
              <div className="text-sm text-slate-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-slate-900 mb-3">Everything You Need to Truly Learn</h2>
            <p className="text-slate-500 text-lg">Not just content — a complete adaptive learning experience.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(f => (
              <div key={f.title} className="card hover:shadow-md transition-shadow">
                <div className={`w-10 h-10 rounded-xl ${f.color} flex items-center justify-center mb-4`}>
                  <f.icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-4 bg-slate-50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-slate-900 mb-3">How It Works</h2>
            <p className="text-slate-500">From zero to mastery in four intelligent steps.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: '1', title: 'Take Assessment', desc: 'Answer a few diagnostic questions to identify your current knowledge level.' },
              { step: '2', title: 'Get Personalized Path', desc: 'AI analyzes your answers and creates a customized learning experience.' },
              { step: '3', title: 'Learn & Practice', desc: 'Study with AI-tailored explanations and adaptive quiz questions.' },
              { step: '4', title: 'Track & Improve', desc: 'See measurable progress with detailed analytics and mastery scores.' },
            ].map(item => (
              <div key={item.step} className="text-center">
                <div className="w-12 h-12 rounded-full bg-primary-600 text-white font-bold text-lg flex items-center justify-center mx-auto mb-4">
                  {item.step}
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">{item.title}</h3>
                <p className="text-sm text-slate-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-gradient-to-br from-primary-600 to-purple-700">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to Experience Personalized Learning?</h2>
          <p className="text-primary-100 mb-8 text-lg">Join students who are learning smarter, not just harder.</p>
          <Link to="/register" className="bg-white text-primary-700 hover:bg-primary-50 font-semibold py-3 px-8 rounded-xl inline-flex items-center gap-2 transition-colors">
            Create Free Account <ArrowRight className="w-4 h-4" />
          </Link>
          <p className="text-primary-200 text-sm mt-4">
            Try demo: <strong className="text-white">alex@demo.com</strong> or <strong className="text-white">sam@demo.com</strong> — password: <strong className="text-white">demo123</strong>
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 border-t border-slate-100 text-center">
        <div className="flex items-center justify-center gap-2 text-slate-600">
          <Brain className="w-4 h-4 text-primary-500" />
          <span className="text-sm font-medium">AI Tutor for Every Learner</span>
        </div>
        <p className="text-xs text-slate-400 mt-1">Adaptive Personalized Learning Platform — Powered by AI</p>
      </footer>
    </div>
  );
}
