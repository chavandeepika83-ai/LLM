import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({ baseURL: API_BASE });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  register: d => api.post('/api/auth/register', d),
  login: d => api.post('/api/auth/login', d),
  me: () => api.get('/api/auth/me'),
};

export const topicsAPI = {
  list: (subject) => api.get('/api/topics/', { params: subject ? { subject } : {} }),
  subjects: () => api.get('/api/topics/subjects'),
  get: id => api.get(`/api/topics/${id}`),
  progress: id => api.get(`/api/topics/${id}/progress`),
};

export const assessmentAPI = {
  questions: id => api.get(`/api/assessment/${id}/questions`),
  submit: d => api.post('/api/assessment/submit', d),
};

export const quizAPI = {
  questions: (topicId, difficulty = 'medium', count = 5) =>
    api.get(`/api/quiz/${topicId}/questions`, { params: { difficulty, count } }),
  submit: d => api.post('/api/quiz/submit', d),
};

export const chatAPI = {
  message: d => api.post('/api/chat/message', d),
  explanation: id => api.get(`/api/chat/explanation/${id}`),
  startSession: topicId => api.post('/api/chat/session/start', null, { params: { topic_id: topicId } }),
};

export const dashboardAPI = {
  stats: () => api.get('/api/dashboard/stats'),
  leaderboard: () => api.get('/api/dashboard/leaderboard'),
};

export const compareAPI = {
  compare: topicId => api.get(`/api/compare/${topicId}`),
};

// Feature 2: Explain Again Differently
export const explainAPI = {
  again: data => api.post('/api/explain/again', data),
  modes: () => api.get('/api/explain/modes'),
  history: topicId => api.get(`/api/explain/history/${topicId}`),
};

// Feature 3: Smart Question Generator
export const smartQuizAPI = {
  questions: data => api.post('/api/smart-quiz/questions', data),
  submit: data => api.post('/api/smart-quiz/submit', data),
};

// Feature 4: Learning Proof & Verification
export const learningProofAPI = {
  pretestQuestions: topicId => api.get(`/api/learning-proof/${topicId}/pretest-questions`),
  submitTest: data => api.post('/api/learning-proof/submit-test', data),
  report: topicId => api.get(`/api/learning-proof/report/${topicId}`),
  summary: topicId => api.get(`/api/learning-proof/summary/${topicId}`),
};

// Feature 5: Dynamic Level Progression
export const progressionAPI = {
  levelHistory: topicId => api.get(`/api/progression/level-history/${topicId}`),
  allTopics: () => api.get('/api/progression/all-topics'),
  unlockStatus: () => api.get('/api/progression/unlock-status'),
  subjectProgression: subject => api.get(`/api/progression/subject-progression/${encodeURIComponent(subject)}`),
  adaptiveProfile: topicId => api.get(`/api/progression/adaptive-profile/${topicId}`),
};

// Unified adaptive learning cycle
export const learningCycleAPI = {
  status: topicId => api.get(`/api/learning-cycle/status/${topicId}`),
  twoStudentDemo: topicId => api.get(`/api/learning-cycle/two-student-demo/${topicId}`),
};

export default api;
