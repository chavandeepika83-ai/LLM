"""
Feature 5: Dynamic Level Progression
- Level history tracking
- Topic unlock system
- Full progression timeline per student per topic/subject
- Progression based on mastery, not just quiz count
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from app import models, auth
from app.database import get_db
from app.adaptive_engine import LEVELS, MASTERY_THRESHOLD

router = APIRouter(prefix="/api/progression", tags=["progression"])


@router.get("/level-history/{topic_id}")
def get_level_history(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Full level-change history for a student on a topic."""
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    history = db.query(models.LevelHistory).filter(
        models.LevelHistory.user_id == current_user.id,
        models.LevelHistory.topic_id == topic_id
    ).order_by(models.LevelHistory.created_at.asc()).all()

    progress = db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id,
        models.TopicProgress.topic_id == topic_id
    ).first()

    return {
        "topic": topic.name,
        "subject": topic.subject,
        "current_level": progress.current_level if progress else "beginner",
        "mastery_score": progress.mastery_score if progress else 0,
        "correct_streak": progress.correct_streak if progress else 0,
        "times_level_changed": progress.times_level_changed if progress else 0,
        "history": [
            {
                "from_level": h.from_level,
                "to_level": h.to_level,
                "trigger": h.trigger,
                "score": h.score_at_change,
                "streak": h.correct_streak_at_change,
                "date": h.created_at.isoformat() if h.created_at else None,
                "is_promotion": LEVELS.index(h.to_level) > LEVELS.index(h.from_level)
                    if h.from_level in LEVELS and h.to_level in LEVELS else True
            }
            for h in history
        ]
    }


@router.get("/all-topics")
def get_all_topic_progression(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Progression summary for ALL topics the student has started."""
    progresses = db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id
    ).all()

    result = []
    for p in progresses:
        topic = db.query(models.Topic).filter(models.Topic.id == p.topic_id).first()
        if not topic:
            continue

        level_idx = LEVELS.index(p.current_level) if p.current_level in LEVELS else 0
        # Determine next unlock requirements
        quizzes_for_next = max(0, 3 - p.correct_streak)
        mastery_for_next = max(0, MASTERY_THRESHOLD - p.mastery_score)

        result.append({
            "topic_id": p.topic_id,
            "topic_name": topic.name,
            "subject": topic.subject,
            "current_level": p.current_level,
            "level_index": level_idx,
            "mastery_score": round(p.mastery_score, 1),
            "correct_streak": p.correct_streak,
            "incorrect_streak": p.incorrect_streak,
            "is_completed": p.is_completed,
            "is_unlocked": p.is_unlocked,
            "total_answered": p.total_questions_answered,
            "total_correct": p.total_correct,
            "times_level_changed": p.times_level_changed,
            "weak_concepts": p.weak_concepts or [],
            "strong_concepts": p.strong_concepts or [],
            "quizzes_needed_for_promotion": quizzes_for_next,
            "mastery_needed_for_promotion": round(mastery_for_next, 1),
            "pretest_score": p.pretest_score,
            "posttest_score": p.posttest_score,
        })

    # Sort by subject then topic order
    result.sort(key=lambda x: (x["subject"], x["topic_id"]))
    return result


@router.get("/unlock-status")
def get_unlock_status(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Check which topics are unlocked for the student."""
    all_topics = db.query(models.Topic).order_by(models.Topic.subject, models.Topic.order_index).all()
    progresses = {p.topic_id: p for p in db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id
    ).all()}

    result = []
    for topic in all_topics:
        p = progresses.get(topic.id)
        # Determine if unlocked: either no prerequisites or student meets required level
        if not topic.prerequisites:
            is_unlocked = True
        else:
            # Check if student has completed prerequisite topics at required level
            is_unlocked = True
            for prereq_id in (topic.prerequisites or []):
                prereq_p = progresses.get(prereq_id)
                if not prereq_p or prereq_p.mastery_score < MASTERY_THRESHOLD:
                    is_unlocked = False
                    break

        current_level = p.current_level if p else None
        mastery = p.mastery_score if p else 0

        result.append({
            "topic_id": topic.id,
            "topic_name": topic.name,
            "subject": topic.subject,
            "required_level": topic.required_level,
            "is_unlocked": is_unlocked,
            "has_started": p is not None,
            "current_level": current_level,
            "mastery_score": mastery,
            "is_completed": p.is_completed if p else False,
        })

    return result


@router.get("/subject-progression/{subject}")
def get_subject_progression(
    subject: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Progression summary across all topics in a subject."""
    topics = db.query(models.Topic).filter(
        models.Topic.subject == subject
    ).order_by(models.Topic.order_index).all()

    progresses = {p.topic_id: p for p in db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id
    ).all()}

    topic_data = []
    total_mastery = 0
    started = 0
    for topic in topics:
        p = progresses.get(topic.id)
        mastery = p.mastery_score if p else 0
        level = p.current_level if p else "not_started"
        if p:
            started += 1
            total_mastery += mastery
        topic_data.append({
            "topic_id": topic.id,
            "topic_name": topic.name,
            "level": level,
            "mastery": mastery,
            "is_completed": p.is_completed if p else False,
            "correct_streak": p.correct_streak if p else 0,
        })

    overall_mastery = (total_mastery / len(topics)) if topics else 0
    overall_level = "not_started"
    if started > 0:
        avg_level_idx = sum(
            LEVELS.index(p.current_level) if p.current_level in LEVELS else 0
            for p in progresses.values()
        ) / max(len(progresses), 1)
        overall_level = LEVELS[min(int(avg_level_idx), 2)]

    return {
        "subject": subject,
        "overall_level": overall_level,
        "overall_mastery": round(overall_mastery, 1),
        "topics_started": started,
        "topics_total": len(topics),
        "topics": topic_data,
    }


@router.get("/adaptive-profile/{topic_id}")
def get_adaptive_profile(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Full adaptive profile used by the UI to display personalised info."""
    from app.adaptive_engine import analyze_student_performance, get_explanation_params
    profile = analyze_student_performance(db, current_user.id, topic_id)
    exp_params = get_explanation_params(profile)

    # Count explain-again requests
    explain_count = db.query(models.ExplainAgainRequest).filter(
        models.ExplainAgainRequest.user_id == current_user.id,
        models.ExplainAgainRequest.topic_id == topic_id
    ).count()

    return {
        **profile,
        "explanation_params": exp_params,
        "explain_again_count": explain_count,
        "next_quiz_difficulty": "easy" if profile["current_level"] == "beginner"
            else "medium" if profile["current_level"] == "intermediate" else "hard",
        "promotion_needed_streak": max(0, 3 - profile["correct_streak"]),
        "points_to_next_badge": max(0, 500 - (db.query(models.User).filter(models.User.id == current_user.id).first().total_points or 0) % 500),
    }
