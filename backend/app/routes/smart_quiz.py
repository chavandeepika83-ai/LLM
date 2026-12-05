"""
Feature 3: Smart Question Generator
- Deduplication via seen_question_ids
- Weak-concept targeting
- Multi-type questions: MCQ, application, problem-solving
- Adaptive difficulty reassessment after every session
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional, Dict
import random
from app import models, auth
from app.database import get_db
from app.adaptive_engine import select_unseen_questions, analyze_student_performance
from app.ai_service import get_ai_questions

router = APIRouter(prefix="/api/smart-quiz", tags=["smart_quiz"])


class SmartQuizRequest(BaseModel):
    topic_id: int
    count: int = 5
    force_difficulty: Optional[str] = None   # override adaptive choice
    target_weak_concepts: bool = True


class AnswerSubmit(BaseModel):
    topic_id: int
    question_results: List[Dict]  # [{question_id, is_correct, chosen_answer, concept_tags}]
    difficulty_used: str
    quiz_attempt_id: Optional[int] = None


class SmartQuizResult(BaseModel):
    new_level: str
    old_level: str
    level_changed: bool
    level_change_reason: Optional[str]
    score: float
    correct: int
    total: int
    weak_concepts: List[str]
    strong_concepts: List[str]
    recommended_difficulty: str
    next_action: str
    points_earned: int
    badges_earned: List[str]
    question_feedback: List[Dict]


BADGES = {100: "perfect_score", 80: "quiz_master", 60: "good_effort"}
POINTS = {"easy": 5, "medium": 10, "hard": 20}


@router.post("/questions")
async def get_smart_questions(
    data: SmartQuizRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """
    Returns a smart, deduplicated, weak-concept-targeted question set.
    """
    topic = db.query(models.Topic).filter(models.Topic.id == data.topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    # Get adaptive profile
    profile = analyze_student_performance(db, current_user.id, data.topic_id)
    progress = db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id,
        models.TopicProgress.topic_id == data.topic_id
    ).first()

    # Determine difficulty
    if data.force_difficulty:
        difficulty = data.force_difficulty
    else:
        level = profile["current_level"]
        rec = profile["recommended_difficulty"]
        # Map
        level_to_diff = {"beginner": "easy", "intermediate": "medium", "advanced": "hard"}
        base_diff = level_to_diff.get(level, "medium")
        diff_up = {"easy": "medium", "medium": "hard", "hard": "hard"}
        diff_down = {"easy": "easy", "medium": "easy", "hard": "medium"}
        if rec == "harder":
            difficulty = diff_up[base_diff]
        elif rec == "easier":
            difficulty = diff_down[base_diff]
        else:
            difficulty = base_diff

    seen_ids = list(progress.seen_question_ids or []) if progress else []
    weak_concepts = profile["weak_concepts"] if data.target_weak_concepts else []

    # Select deduplicated questions
    selected = select_unseen_questions(
        db, data.topic_id, difficulty, seen_ids, data.count, weak_concepts
    )

    # Pad with AI if not enough DB questions
    if len(selected) < data.count:
        ai_q = await get_ai_questions(
            data.topic_id, topic.name, topic.subject, difficulty,
            data.count - len(selected)
        )
        ai_formatted = [
            {
                "id": 9000 + i,
                "text": q["text"],
                "options": q["options"],
                "correct_answer": q["correct_answer"],
                "difficulty": difficulty,
                "explanation": q.get("explanation", ""),
                "hint": q.get("hint"),
                "question_type": "mcq",
                "weak_concept_tags": weak_concepts[:2] if weak_concepts else [],
                "is_ai": True
            }
            for i, q in enumerate(ai_q)
        ]
    else:
        ai_formatted = []

    result = []
    for q in selected:
        # Provide hint to beginners and struggling students
        show_hint = profile["current_level"] == "beginner" or profile["incorrect_streak"] >= 2
        hint = None
        if show_hint and q.explanation:
            hint = q.explanation[:100] + "..." if len(q.explanation) > 100 else q.explanation
        result.append({
            "id": q.id,
            "text": q.text,
            "options": q.options,
            "difficulty": q.difficulty,
            "question_type": q.question_type or "mcq",
            "hint": hint,
            "explanation": q.explanation,
            "weak_concept_tags": q.weak_concept_tags or [],
            "is_ai": False
        })

    result.extend(ai_formatted)

    return {
        "questions": result[:data.count],
        "difficulty": difficulty,
        "adaptive_profile": {
            "current_level": profile["current_level"],
            "recommended_difficulty": profile["recommended_difficulty"],
            "weak_concepts": profile["weak_concepts"][:5],
            "avg_recent_score": profile["avg_recent_score"]
        }
    }


@router.post("/submit", response_model=SmartQuizResult)
async def submit_smart_quiz(
    data: AnswerSubmit,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Submit quiz answers — updates all 5 feature tracking."""
    from app.adaptive_engine import (
        compute_new_level, record_level_change, update_weak_concepts
    )

    topic = db.query(models.Topic).filter(models.Topic.id == data.topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    total = len(data.question_results)
    correct = sum(1 for qr in data.question_results if qr.get("is_correct"))
    score = (correct / total * 100) if total > 0 else 0
    points = int((score / 100) * POINTS.get(data.difficulty_used, 10) * total)

    # Load or create progress
    progress = db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id,
        models.TopicProgress.topic_id == data.topic_id
    ).first()

    old_level = progress.current_level if progress else "beginner"

    if not progress:
        progress = models.TopicProgress(
            user_id=current_user.id,
            topic_id=data.topic_id,
            current_level="beginner" if score < 50 else "intermediate" if score < 80 else "advanced",
            mastery_score=score,
            weak_concepts=[],
            strong_concepts=[],
            seen_question_ids=[]
        )
        db.add(progress)
        db.flush()

    # Update streaks
    if score >= 80:
        progress.correct_streak += 1
        progress.incorrect_streak = 0
    elif score < 50:
        progress.incorrect_streak += 1
        progress.correct_streak = 0
    else:
        progress.correct_streak = max(0, progress.correct_streak - 1)
        progress.incorrect_streak = max(0, progress.incorrect_streak - 1)

    progress.total_questions_answered += total
    progress.total_correct += correct
    progress.mastery_score = (progress.total_correct / progress.total_questions_answered) * 100

    # Update seen question IDs (Feature 3 deduplication)
    seen = set(progress.seen_question_ids or [])
    for qr in data.question_results:
        qid = qr.get("question_id")
        if qid and qid < 9000:  # Only real DB questions
            seen.add(qid)
    # Keep only last 50 seen IDs to avoid perpetual lockout
    progress.seen_question_ids = list(seen)[-50:]

    # Feature 3: Update weak concepts
    q_ids = [qr.get("question_id") for qr in data.question_results if qr.get("question_id", 0) < 9000]
    db_questions = db.query(models.Question).filter(models.Question.id.in_(q_ids)).all() if q_ids else []
    update_weak_concepts(db, progress, data.question_results, db_questions)

    # Record individual question performance
    for qr in data.question_results:
        qid = qr.get("question_id")
        if not qid or qid >= 9000:
            continue
        perf = db.query(models.QuestionPerformance).filter(
            models.QuestionPerformance.user_id == current_user.id,
            models.QuestionPerformance.question_id == qid
        ).first()
        if perf:
            perf.attempts += 1
            perf.is_correct = qr.get("is_correct", False)
            from sqlalchemy.sql import func
            perf.last_attempted_at = func.now()
        else:
            perf = models.QuestionPerformance(
                user_id=current_user.id,
                question_id=qid,
                topic_id=data.topic_id,
                is_correct=qr.get("is_correct", False)
            )
            db.add(perf)

    # Feature 5: Compute new level
    new_level, change_reason = compute_new_level(
        progress.current_level,
        progress.correct_streak,
        progress.incorrect_streak,
        progress.mastery_score
    )
    level_changed = new_level != old_level

    if level_changed:
        record_level_change(
            db, current_user.id, data.topic_id,
            old_level, new_level, "quiz", score, progress.correct_streak
        )
        progress.current_level = new_level
        progress.times_level_changed += 1
        # Check topic completion
        if new_level == "advanced" and progress.mastery_score >= 85:
            progress.is_completed = True

    # Points + badges
    current_user.total_points += points
    new_badges = []
    for threshold, badge in BADGES.items():
        if score >= threshold and badge not in (current_user.badges or []):
            new_badges.append(badge)
    if new_badges:
        current_user.badges = list(current_user.badges or []) + new_badges

    # Save quiz attempt with new fields
    attempt = models.QuizAttempt(
        user_id=current_user.id,
        topic_id=data.topic_id,
        score=score,
        total_questions=total,
        correct_answers=correct,
        difficulty_level=data.difficulty_used,
        points_earned=points,
        level_before=old_level,
        level_after=new_level
    )
    db.add(attempt)
    db.commit()

    # Build per-question feedback
    q_map = {q.id: q for q in db_questions}
    question_feedback = []
    for qr in data.question_results:
        qid = qr.get("question_id", 0)
        q = q_map.get(qid)
        question_feedback.append({
            "question_id": qid,
            "is_correct": qr.get("is_correct"),
            "correct_answer": q.correct_answer if q else 0,
            "explanation": q.explanation if q else "",
            "concept_tags": q.weak_concept_tags or [] if q else [],
        })

    # Determine next action
    if level_changed and new_level > old_level:
        next_action = f"🎉 You've been promoted to {new_level}! Try a harder challenge."
    elif level_changed:
        next_action = f"Let's strengthen your foundation at {new_level} level before moving on."
    elif score >= 80:
        next_action = "Excellent! Keep going — one more great quiz and you'll level up!"
    elif score >= 60:
        next_action = "Good effort! Review the weak concepts and try another quiz."
    else:
        next_action = "Let's review the material together. Click 'Explain Again' for a fresh approach!"

    return SmartQuizResult(
        new_level=new_level,
        old_level=old_level,
        level_changed=level_changed,
        level_change_reason=change_reason,
        score=score,
        correct=correct,
        total=total,
        weak_concepts=progress.weak_concepts or [],
        strong_concepts=progress.strong_concepts or [],
        recommended_difficulty=data.difficulty_used,
        next_action=next_action,
        points_earned=points,
        badges_earned=new_badges,
        question_feedback=question_feedback
    )
