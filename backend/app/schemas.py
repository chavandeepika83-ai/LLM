from pydantic import BaseModel, EmailStr
from typing import Optional, List, Any, Dict
from datetime import datetime


# Auth
class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str
    learning_preferences: Optional[Dict] = {}


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str
    user: "UserOut"


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    total_points: int
    badges: List[str]
    created_at: datetime

    class Config:
        from_attributes = True


# Topics
class TopicOut(BaseModel):
    id: int
    subject: str
    name: str
    description: Optional[str]
    order_index: int

    class Config:
        from_attributes = True


# Assessment
class AssessmentQuestion(BaseModel):
    id: int
    text: str
    options: List[str]
    difficulty: str


class SubmitAssessment(BaseModel):
    topic_id: int
    assessment_type: str = "initial"
    answers: List[int]
    question_ids: List[int]


class AssessmentResult(BaseModel):
    score: float
    correct_answers: int
    total_questions: int
    determined_level: str
    knowledge_gaps: List[str]
    recommendations: List[str]


# Topic Progress
class TopicProgressOut(BaseModel):
    id: int
    topic_id: int
    current_level: str
    mastery_score: float
    correct_streak: int
    total_questions_answered: int
    total_correct: int
    is_completed: bool

    class Config:
        from_attributes = True


# Quiz
class QuizQuestion(BaseModel):
    id: int
    text: str
    options: List[str]
    difficulty: str
    hint: Optional[str] = None


class SubmitQuiz(BaseModel):
    topic_id: int
    answers: List[int]
    question_ids: List[int]
    difficulty_level: str


class QuizResult(BaseModel):
    score: float
    correct_answers: int
    total_questions: int
    new_level: str
    points_earned: int
    feedback: str
    question_results: List[Dict]


# Chat
class ChatMessage(BaseModel):
    topic_id: int
    message: str
    session_id: Optional[int] = None


class ChatResponse(BaseModel):
    response: str
    suggested_questions: List[str]


# Dashboard
class DashboardStats(BaseModel):
    user: UserOut
    total_topics_started: int
    total_topics_completed: int
    overall_mastery: float
    total_quiz_attempts: int
    average_quiz_score: float
    recent_sessions: List[Dict]
    topic_progress: List[Dict]
    achievements: List[Dict]


# Comparison
class ComparisonRequest(BaseModel):
    topic_id: int


class StudentProfile(BaseModel):
    name: str
    level: str
    explanation: str
    sample_question: str
    hints: List[str]
    next_steps: List[str]
