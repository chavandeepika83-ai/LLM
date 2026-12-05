"""
Unified Adaptive Learning Cycle — Feature Integration Endpoint
Implements the 9-step cycle:
1. Assess knowledge  2. Identify understanding  3. Personalize explanations
4. Generate questions  5. Evaluate answers  6. Explain differently if needed
7. Verify learning  8. Update level  9. Recommend next activity
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from app import models, auth
from app.database import get_db
from app.adaptive_engine import analyze_student_performance, get_explanation_params, LEVELS

router = APIRouter(prefix="/api/learning-cycle", tags=["learning_cycle"])


class CycleStatus(BaseModel):
    topic_id: int
    student_id: Optional[int] = None   # None = current user


@router.get("/status/{topic_id}")
def get_cycle_status(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """
    Returns the full adaptive cycle state for a student on a topic.
    The UI uses this to decide which step to show next.
    """
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    profile = analyze_student_performance(db, current_user.id, topic_id)
    exp_params = get_explanation_params(profile)

    progress = db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id,
        models.TopicProgress.topic_id == topic_id
    ).first()

    # Determine which step of the learning cycle the student is at
    assessments = db.query(models.Assessment).filter(
        models.Assessment.user_id == current_user.id,
        models.Assessment.topic_id == topic_id
    ).all()

    has_pretest  = any(a.assessment_type == "pretest"  for a in assessments)
    has_initial  = any(a.assessment_type == "initial"  for a in assessments)
    has_posttest = any(a.assessment_type == "posttest" for a in assessments)
    has_quiz     = db.query(models.QuizAttempt).filter(
        models.QuizAttempt.user_id == current_user.id,
        models.QuizAttempt.topic_id == topic_id
    ).count() > 0

    explain_count = db.query(models.ExplainAgainRequest).filter(
        models.ExplainAgainRequest.user_id == current_user.id,
        models.ExplainAgainRequest.topic_id == topic_id
    ).count()

    # Recommend next step
    if not has_pretest and not has_initial:
        next_step = "pretest"
        next_step_label = "Take the Pre-Test to establish your baseline"
        next_url = f"/proof/{topic_id}"
    elif not has_quiz:
        next_step = "learn_and_quiz"
        next_step_label = "Start learning and take your first quiz"
        next_url = f"/learn/{topic_id}"
    elif profile["incorrect_streak"] >= 2:
        next_step = "explain_again"
        next_step_label = "Get a different explanation for the concepts you're struggling with"
        next_url = f"/learn/{topic_id}"
    elif not has_posttest and has_quiz:
        next_step = "posttest"
        next_step_label = "Take the Post-Test to verify your learning improvement"
        next_url = f"/proof/{topic_id}"
    elif profile["mastery_score"] >= 85 and profile["current_level"] != "advanced":
        next_step = "level_up"
        next_step_label = f"You're ready to advance to {LEVELS[min(LEVELS.index(profile['current_level']) + 1, 2)]} level!"
        next_url = f"/smart-quiz/{topic_id}"
    else:
        next_step = "practice"
        next_step_label = "Keep practicing with the Smart Quiz to improve further"
        next_url = f"/smart-quiz/{topic_id}"

    # Level history
    level_history = db.query(models.LevelHistory).filter(
        models.LevelHistory.user_id == current_user.id,
        models.LevelHistory.topic_id == topic_id
    ).order_by(models.LevelHistory.created_at.desc()).limit(3).all()

    return {
        # Student state
        "student": {
            "id": current_user.id,
            "name": current_user.name,
            "points": current_user.total_points,
        },
        "topic": {"id": topic.id, "name": topic.name, "subject": topic.subject},

        # Cycle steps completed
        "cycle_progress": {
            "step1_assessed":    has_pretest or has_initial,
            "step2_level_known": bool(progress),
            "step3_explained":   bool(progress and progress.total_questions_answered > 0),
            "step4_quiz_taken":  has_quiz,
            "step5_answered":    has_quiz,
            "step6_explained_again": explain_count > 0,
            "step7_verified":    has_posttest,
            "step8_level_updated": len(level_history) > 0,
            "step9_recommended": True,
        },

        # Adaptive profile (Feature 1)
        "adaptive_profile": profile,
        "explanation_params": exp_params,

        # Next recommended action
        "next_step": next_step,
        "next_step_label": next_step_label,
        "next_url": next_url,

        # Feature-specific data
        "explain_again_count": explain_count,
        "pretest_score": progress.pretest_score if progress else None,
        "posttest_score": progress.posttest_score if progress else None,
        "improvement": (
            progress.posttest_score - progress.pretest_score
            if progress and progress.pretest_score is not None and progress.posttest_score is not None
            else None
        ),
        "recent_level_changes": [
            {"from": lh.from_level, "to": lh.to_level, "trigger": lh.trigger}
            for lh in level_history
        ],
    }


@router.get("/two-student-demo/{topic_id}")
async def two_student_demo(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """
    Enhanced two-student demo showing all 5 features side-by-side.
    Uses the two demo accounts (alex@demo.com / sam@demo.com) if they exist,
    otherwise uses generative mock data.
    """
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    # Try to load real demo student data
    alex = db.query(models.User).filter(models.User.email == "alex@demo.com").first()
    sam  = db.query(models.User).filter(models.User.email == "sam@demo.com").first()

    def get_demo_profile(user, demo_level):
        if not user:
            return None
        profile = analyze_student_performance(db, user.id, topic_id)
        exp_params = get_explanation_params(profile)
        progress = db.query(models.TopicProgress).filter(
            models.TopicProgress.user_id == user.id,
            models.TopicProgress.topic_id == topic_id
        ).first()
        return {
            "name": user.name,
            "level": progress.current_level if progress else demo_level,
            "mastery": progress.mastery_score if progress else (75.0 if demo_level == "advanced" else 20.0),
            "correct_streak": progress.correct_streak if progress else (4 if demo_level == "advanced" else 0),
            "weak_concepts": progress.weak_concepts if progress else ([] if demo_level == "advanced" else ["basics", "fundamentals"]),
            "strong_concepts": progress.strong_concepts if progress else (["analysis", "application"] if demo_level == "advanced" else []),
            "explanation_complexity": exp_params["complexity"],
            "approach": exp_params["approach"],
            "include_hints": exp_params["include_hints"],
            "quiz_difficulty": "hard" if demo_level == "advanced" else "easy",
            "points": user.total_points,
        }

    alex_data = get_demo_profile(alex, "advanced") or {
        "name": "Alex (Advanced)", "level": "advanced", "mastery": 85, "correct_streak": 4,
        "weak_concepts": [], "strong_concepts": ["analysis", "problem_solving"],
        "explanation_complexity": "rigorous", "approach": "analytical",
        "include_hints": False, "quiz_difficulty": "hard", "points": 850
    }
    sam_data = get_demo_profile(sam, "beginner") or {
        "name": "Sam (Beginner)", "level": "beginner", "mastery": 25, "correct_streak": 0,
        "weak_concepts": ["basics", "definitions"], "strong_concepts": [],
        "explanation_complexity": "very_simple", "approach": "analogy_first",
        "include_hints": True, "quiz_difficulty": "easy", "points": 120
    }

    return {
        "topic": {"id": topic.id, "name": topic.name, "subject": topic.subject},
        "alex": alex_data,
        "sam": sam_data,
        "comparison_points": [
            {
                "feature": "Explanation Style",
                "alex": f"{alex_data['explanation_complexity']} — {alex_data['approach']}",
                "sam":  f"{sam_data['explanation_complexity']} — {sam_data['approach']}"
            },
            {
                "feature": "Quiz Difficulty",
                "alex": alex_data["quiz_difficulty"].upper(),
                "sam":  sam_data["quiz_difficulty"].upper()
            },
            {
                "feature": "Hints Provided",
                "alex": "No hints (advanced)",
                "sam":  "Full hints + step-by-step"
            },
            {
                "feature": "Weak Concepts",
                "alex": ", ".join(alex_data["weak_concepts"]) or "None — well rounded",
                "sam":  ", ".join(sam_data["weak_concepts"]) or "Still identifying"
            },
            {
                "feature": "Explain Again Modes",
                "alex": "Analogy → Real-Life → Advanced Analysis",
                "sam":  "Simple → Step-by-Step → Visual"
            },
        ]
    }
