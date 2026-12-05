import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

// Pages — original
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import SubjectsPage from './pages/SubjectsPage';
import AssessmentPage from './pages/AssessmentPage';
import LearningPage from './pages/LearningPage';
import QuizPage from './pages/QuizPage';
import ProgressPage from './pages/ProgressPage';
import ComparePage from './pages/ComparePage';
// Pages — 5 new features
import SmartQuizPage from './pages/SmartQuizPage';
import LearningProofPage from './pages/LearningProofPage';
import ProgressionPage from './pages/ProgressionPage';

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/dashboard" /> : <LandingPage />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <RegisterPage />} />

      <Route path="/dashboard" element={
        <ProtectedRoute><Layout><DashboardPage /></Layout></ProtectedRoute>
      } />
      <Route path="/subjects" element={
        <ProtectedRoute><Layout><SubjectsPage /></Layout></ProtectedRoute>
      } />
      <Route path="/assessment/:topicId" element={
        <ProtectedRoute><Layout><AssessmentPage /></Layout></ProtectedRoute>
      } />
      <Route path="/learn/:topicId" element={
        <ProtectedRoute><Layout><LearningPage /></Layout></ProtectedRoute>
      } />
      <Route path="/quiz/:topicId" element={
        <ProtectedRoute><Layout><QuizPage /></Layout></ProtectedRoute>
      } />
      <Route path="/progress" element={
        <ProtectedRoute><Layout><ProgressPage /></Layout></ProtectedRoute>
      } />
      <Route path="/compare" element={
        <ProtectedRoute><Layout><ComparePage /></Layout></ProtectedRoute>
      } />
      {/* Feature 3: Smart Quiz */}
      <Route path="/smart-quiz/:topicId" element={
        <ProtectedRoute><Layout><SmartQuizPage /></Layout></ProtectedRoute>
      } />
      {/* Feature 4: Learning Proof */}
      <Route path="/proof/:topicId" element={
        <ProtectedRoute><Layout><LearningProofPage /></Layout></ProtectedRoute>
      } />
      {/* Feature 5: Progression (global or per-topic) */}
      <Route path="/progression" element={
        <ProtectedRoute><Layout><ProgressionPage /></Layout></ProtectedRoute>
      } />
      <Route path="/progression/:topicId" element={
        <ProtectedRoute><Layout><ProgressionPage /></Layout></ProtectedRoute>
      } />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: { borderRadius: '12px', fontSize: '14px' },
            success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
