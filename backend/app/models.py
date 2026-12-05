from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, JSON, Text, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
import enum


class LearningLevel(str, enum.Enum):
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    avatar_color = Column(String(20), default="#6366f1")
    learning_preferences = Column(JSON, default={})
    total_points = Column(Integer, default=0)
    badges = Column(JSON, default=[])
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    sessions = relationship("LearningSession", back_populates="user")
    assessments = relationship("Assessment", back_populates="user")
    quiz_attempts = relationship("QuizAttempt", back_populates="user")
    topic_progress = relationship("TopicProgress", back_populates="user")
    # Feature 4 & 5
    level_history = relationship("LevelHistory", back_populates="user")
    question_performance = relationship("QuestionPerformance", back_populates="user")


class Topic(Base):
    __tablename__ = "topics"

    id = Column(Integer, primary_key=True, index=True)
    subject = Column(String(100), nullable=False)
    name = Column(String(200), nullable=False)
    description = Column(Text)
    order_index = Column(Integer, default=0)
    prerequisites = Column(JSON, default=[])
    # Feature 5: unlock requirement
    required_level = Column(String(20), default="beginner")  # min level to access

    questions = relationship("Question", back_populates="topic")
    topic_progress = relationship("TopicProgress", back_populates="topic")


class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False)
    text = Column(Text, nullable=False)
    options = Column(JSON, nullable=False)
    correct_answer = Column(Integer, nullable=False)
    explanation = Column(Text)
    difficulty = Column(String(20), default="medium")
    tags = Column(JSON, default=[])
    # Feature 3: question type classification
    question_type = Column(String(30), default="mcq")  # mcq | short_answer | application | problem_solving
    weak_concept_tags = Column(JSON, default=[])       # concepts this question targets
    is_ai_generated = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    topic = relationship("Topic", back_populates="questions")
    performances = relationship("QuestionPerformance", back_populates="question")


class TopicProgress(Base):
    __tablename__ = "topic_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False)
    current_level = Column(String(20), default="beginner")
    mastery_score = Column(Float, default=0.0)
    correct_streak = Column(Integer, default=0)
    incorrect_streak = Column(Integer, default=0)
    total_questions_answered = Column(Integer, default=0)
    total_correct = Column(Integer, default=0)
    is_completed = Column(Boolean, default=False)
    # Feature 1 & 3: weak concept tracking
    weak_concepts = Column(JSON, default=[])          # list of concept tags student struggles with
    strong_concepts = Column(JSON, default=[])        # mastered concept tags
    seen_question_ids = Column(JSON, default=[])      # Feature 3: avoid question repetition
    # Feature 4: pre/post test tracking
    pretest_score = Column(Float, nullable=True)
    posttest_score = Column(Float, nullable=True)
    pretest_at = Column(DateTime(timezone=True), nullable=True)
    posttest_at = Column(DateTime(timezone=True), nullable=True)
    # Feature 5: unlock + progression
    is_unlocked = Column(Boolean, default=True)       # unlocked by meeting prerequisites
    times_level_changed = Column(Integer, default=0)
    started_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="topic_progress")
    topic = relationship("Topic", back_populates="topic_progress")


class Assessment(Base):
    __tablename__ = "assessments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False)
    # Feature 4: "pretest" | "posttest" | "retention" | "initial" | "final"
    assessment_type = Column(String(20), default="initial")
    score = Column(Float, nullable=False)
    total_questions = Column(Integer, nullable=False)
    correct_answers = Column(Integer, nullable=False)
    answers = Column(JSON, default=[])
    question_ids = Column(JSON, default=[])            # store for comparison
    determined_level = Column(String(20), nullable=False)
    # Feature 4: concept-wise breakdown
    concepts_assessed = Column(JSON, default=[])       # {concept: score}
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="assessments")


class LearningSession(Base):
    __tablename__ = "learning_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False)
    duration_minutes = Column(Integer, default=0)
    concepts_covered = Column(JSON, default=[])
    chat_messages = Column(JSON, default=[])
    # Feature 2: track explanation modes already used
    explanation_modes_used = Column(JSON, default=[])
    started_at = Column(DateTime(timezone=True), server_default=func.now())
    ended_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="sessions")


class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False)
    score = Column(Float, nullable=False)
    total_questions = Column(Integer, nullable=False)
    correct_answers = Column(Integer, nullable=False)
    difficulty_level = Column(String(20), nullable=False)
    questions_data = Column(JSON, default=[])
    points_earned = Column(Integer, default=0)
    # Feature 1 & 3: per-question concept performance
    concept_scores = Column(JSON, default={})          # {concept: correct_count}
    level_before = Column(String(20), nullable=True)   # Feature 5: level snapshot
    level_after = Column(String(20), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="quiz_attempts")


# ─────────────── NEW TABLES FOR 5 FEATURES ───────────────

class LevelHistory(Base):
    """Feature 5: Track every level change per student per topic."""
    __tablename__ = "level_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False)
    from_level = Column(String(20), nullable=False)
    to_level = Column(String(20), nullable=False)
    trigger = Column(String(50), default="quiz")       # quiz | assessment | manual
    score_at_change = Column(Float, nullable=True)
    correct_streak_at_change = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="level_history")


class QuestionPerformance(Base):
    """Feature 3: Track individual question performance to identify weak concepts."""
    __tablename__ = "question_performance"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=False)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False)
    is_correct = Column(Boolean, nullable=False)
    attempts = Column(Integer, default=1)
    last_attempted_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="question_performance")
    question = relationship("Question", back_populates="performances")


class ExplainAgainRequest(Base):
    """Feature 2: Track explain-again requests to avoid repeating modes."""
    __tablename__ = "explain_again_requests"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False)
    concept = Column(String(200), nullable=True)
    mode_used = Column(String(50), nullable=False)     # simple | real_life | analogy | step_by_step | visual
    response_text = Column(Text, nullable=True)
    was_helpful = Column(Boolean, nullable=True)       # from thumbs up/down feedback
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class LearningReport(Base):
    """Feature 4: Generated learning verification reports."""
    __tablename__ = "learning_reports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False)
    pretest_score = Column(Float, nullable=True)
    posttest_score = Column(Float, nullable=True)
    improvement_pct = Column(Float, nullable=True)
    concepts_mastered = Column(JSON, default=[])
    concepts_needing_work = Column(JSON, default=[])
    retention_score = Column(Float, nullable=True)     # retention test score
    retention_tested_at = Column(DateTime(timezone=True), nullable=True)
    report_data = Column(JSON, default={})             # full structured report
    generated_at = Column(DateTime(timezone=True), server_default=func.now())
