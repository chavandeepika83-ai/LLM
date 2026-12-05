from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app import models, auth
from app.database import get_db

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

BADGE_INFO = {
    "fast_learner": {"label": "Fast Learner", "icon": "⚡", "description": "Completed a topic quickly"},
    "quiz_master": {"label": "Quiz Master", "icon": "🏆", "description": "Scored 80%+ on a quiz"},
    "perfect_score": {"label": "Perfect Score", "icon": "💯", "description": "Got 100% on a quiz"},
    "week_streak": {"label": "Week Streak", "icon": "🔥", "description": "Studied 7 days in a row"},
    "first_quiz": {"label": "First Quiz", "icon": "🌟", "description": "Completed your first quiz"},
    "good_effort": {"label": "Good Effort", "icon": "👍", "description": "Scored 60%+ on a quiz"},
}


@router.get("/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    # Topic progress
    topic_progresses = db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id
    ).all()

    topics_started = len(topic_progresses)
    topics_completed = sum(1 for tp in topic_progresses if tp.is_completed)

    overall_mastery = 0.0
    if topic_progresses:
        overall_mastery = sum(tp.mastery_score for tp in topic_progresses) / len(topic_progresses)

    # Quiz attempts
    quiz_attempts = db.query(models.QuizAttempt).filter(
        models.QuizAttempt.user_id == current_user.id
    ).order_by(models.QuizAttempt.created_at.desc()).limit(10).all()

    avg_score = 0.0
    if quiz_attempts:
        avg_score = sum(q.score for q in quiz_attempts) / len(quiz_attempts)

    # Build topic progress detail
    topic_detail = []
    for tp in topic_progresses:
        topic = db.query(models.Topic).filter(models.Topic.id == tp.topic_id).first()
        if topic:
            topic_detail.append({
                "topic_id": tp.topic_id,
                "topic_name": topic.name,
                "subject": topic.subject,
                "current_level": tp.current_level,
                "mastery_score": round(tp.mastery_score, 1),
                "total_answered": tp.total_questions_answered,
                "total_correct": tp.total_correct,
                "is_completed": tp.is_completed,
                "correct_streak": tp.correct_streak
            })

    # Recent sessions
    recent_sessions = db.query(models.LearningSession).filter(
        models.LearningSession.user_id == current_user.id
    ).order_by(models.LearningSession.started_at.desc()).limit(5).all()

    session_detail = []
    for s in recent_sessions:
        topic = db.query(models.Topic).filter(models.Topic.id == s.topic_id).first()
        session_detail.append({
            "session_id": s.id,
            "topic_name": topic.name if topic else "Unknown",
            "subject": topic.subject if topic else "Unknown",
            "started_at": s.started_at.isoformat() if s.started_at else None,
            "messages_count": len(s.chat_messages or [])
        })

    # Achievements
    achievements = []
    for badge_id in (current_user.badges or []):
        info = BADGE_INFO.get(badge_id, {"label": badge_id, "icon": "🎖️", "description": "Achievement unlocked"})
        achievements.append({"id": badge_id, **info})

    # Quiz history for chart
    quiz_history = []
    for qa in reversed(quiz_attempts):
        topic = db.query(models.Topic).filter(models.Topic.id == qa.topic_id).first()
        quiz_history.append({
            "date": qa.created_at.isoformat() if qa.created_at else None,
            "score": round(qa.score, 1),
            "topic": topic.name if topic else "Unknown",
            "points": qa.points_earned
        })

    return {
        "user": {
            "id": current_user.id,
            "name": current_user.name,
            "email": current_user.email,
            "total_points": current_user.total_points,
            "badges": current_user.badges or [],
            "created_at": current_user.created_at.isoformat() if current_user.created_at else None
        },
        "stats": {
            "topics_started": topics_started,
            "topics_completed": topics_completed,
            "overall_mastery": round(overall_mastery, 1),
            "total_quiz_attempts": len(quiz_attempts),
            "average_quiz_score": round(avg_score, 1),
            "total_points": current_user.total_points,
            "total_badges": len(current_user.badges or [])
        },
        "topic_progress": topic_detail,
        "recent_sessions": session_detail,
        "quiz_history": quiz_history,
        "achievements": achievements
    }


@router.get("/leaderboard")
def get_leaderboard(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    top_users = db.query(models.User).order_by(models.User.total_points.desc()).limit(10).all()
    return [
        {"name": u.name, "points": u.total_points, "badges": len(u.badges or []), "is_me": u.id == current_user.id}
        for u in top_users
    ]
