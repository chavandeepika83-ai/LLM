"""
Feature 4: Learning Proof & Verification
- Pre-test before teaching
- Post-test after learning session
- Improvement comparison + reports
- Retention assessments
- Concept-wise mastery tracking
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.sql import func
from pydantic import BaseModel
from typing import List, Optional, Dict
import random
from datetime import datetime
from app import models, auth
from app.database import get_db
from app.ai_service import get_ai_questions

router = APIRouter(prefix="/api/learning-proof", tags=["learning_proof"])


class PrePostTestSubmit(BaseModel):
    topic_id: int
    test_type: str           # "pretest" | "posttest" | "retention"
    question_ids: List[int]
    answers: List[int]


class LearningReportRequest(BaseModel):
    topic_id: int


def _determine_level(score: float) -> str:
    if score >= 80: return "advanced"
    if score >= 50: return "intermediate"
    return "beginner"


def _build_concept_scores(question_ids, answers, db) -> Dict[str, Dict]:
    """Map concept tags to correct/total counts."""
    scores = {}
    for qid, ans in zip(question_ids, answers):
        if qid >= 9000:
            continue
        q = db.query(models.Question).filter(models.Question.id == qid).first()
        if not q:
            continue
        tags = q.weak_concept_tags or q.tags or ["general"]
        is_correct = (q.correct_answer == ans)
        for tag in tags:
            if tag not in scores:
                scores[tag] = {"correct": 0, "total": 0}
            scores[tag]["total"] += 1
            if is_correct:
                scores[tag]["correct"] += 1
    return scores


@router.get("/{topic_id}/pretest-questions")
async def get_pretest_questions(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Get questions for the pre-test (balanced across difficulties)."""
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    questions = []
    for diff, cnt in [("easy", 2), ("medium", 2), ("hard", 1)]:
        q_list = db.query(models.Question).filter(
            models.Question.topic_id == topic_id,
            models.Question.difficulty == diff
        ).all()
        if q_list:
            questions.extend(random.sample(q_list, min(cnt, len(q_list))))

    if not questions:
        ai_q = await get_ai_questions(topic_id, topic.name, topic.subject, "medium", 5)
        return [{"id": 9000 + i, "text": q["text"], "options": q["options"], "difficulty": "medium"} for i, q in enumerate(ai_q)]

    random.shuffle(questions)
    return [{"id": q.id, "text": q.text, "options": q.options, "difficulty": q.difficulty} for q in questions[:5]]


@router.post("/submit-test")
def submit_prepost_test(
    data: PrePostTestSubmit,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Submit a pre-test, post-test, or retention test."""
    topic = db.query(models.Topic).filter(models.Topic.id == data.topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    total = len(data.question_ids)
    correct = 0
    for qid, ans in zip(data.question_ids, data.answers):
        if qid >= 9000:
            if ans == 0: correct += 1
        else:
            q = db.query(models.Question).filter(models.Question.id == qid).first()
            if q and q.correct_answer == ans:
                correct += 1

    score = (correct / total * 100) if total > 0 else 0
    level = _determine_level(score)
    concept_scores = _build_concept_scores(data.question_ids, data.answers, db)

    # Store assessment record
    assessment = models.Assessment(
        user_id=current_user.id,
        topic_id=data.topic_id,
        assessment_type=data.test_type,
        score=score,
        total_questions=total,
        correct_answers=correct,
        answers=data.answers,
        question_ids=data.question_ids,
        determined_level=level,
        concepts_assessed=concept_scores
    )
    db.add(assessment)

    # Update topic progress with pre/post test score
    progress = db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id,
        models.TopicProgress.topic_id == data.topic_id
    ).first()
    if not progress:
        progress = models.TopicProgress(
            user_id=current_user.id,
            topic_id=data.topic_id,
            current_level=level,
            mastery_score=score
        )
        db.add(progress)
        db.flush()

    now = datetime.utcnow()
    if data.test_type == "pretest":
        progress.pretest_score = score
        progress.pretest_at = now
        if not progress.current_level:
            progress.current_level = level
    elif data.test_type == "posttest":
        progress.posttest_score = score
        progress.posttest_at = now

    db.commit()

    return {
        "test_type": data.test_type,
        "score": score,
        "correct": correct,
        "total": total,
        "level": level,
        "concept_scores": concept_scores,
        "message": _test_message(data.test_type, score)
    }


def _test_message(test_type: str, score: float) -> str:
    if test_type == "pretest":
        return f"Pre-test complete! Score: {score:.0f}%. Now let's start learning — your AI tutor will personalize everything based on this result."
    elif test_type == "posttest":
        return f"Post-test complete! Score: {score:.0f}%. Check your Learning Report to see how much you've improved!"
    else:
        return f"Retention test complete! Score: {score:.0f}%. This measures how well you've retained what you learned."


@router.get("/report/{topic_id}")
def get_learning_report(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Generate a full learning verification report."""
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    progress = db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id,
        models.TopicProgress.topic_id == topic_id
    ).first()

    # Get all assessments for this topic
    assessments = db.query(models.Assessment).filter(
        models.Assessment.user_id == current_user.id,
        models.Assessment.topic_id == topic_id
    ).order_by(models.Assessment.created_at.asc()).all()

    pretest  = next((a for a in assessments if a.assessment_type == "pretest"),  None)
    posttest = next((a for a in assessments if a.assessment_type == "posttest"), None)
    initial  = next((a for a in assessments if a.assessment_type == "initial"),  None)
    retention_tests = [a for a in assessments if a.assessment_type == "retention"]

    # Scores
    pretest_score  = pretest.score  if pretest  else (initial.score if initial else None)
    posttest_score = posttest.score if posttest else None
    improvement = None
    if pretest_score is not None and posttest_score is not None:
        improvement = posttest_score - pretest_score

    # Quiz score trend
    quiz_attempts = db.query(models.QuizAttempt).filter(
        models.QuizAttempt.user_id == current_user.id,
        models.QuizAttempt.topic_id == topic_id
    ).order_by(models.QuizAttempt.created_at.asc()).all()

    quiz_scores = [{"score": a.score, "level": a.difficulty_level,
                    "date": a.created_at.isoformat() if a.created_at else None} for a in quiz_attempts]

    # Concept mastery
    concepts_mastered = []
    concepts_needing_work = []

    if progress:
        concepts_mastered   = progress.strong_concepts or []
        concepts_needing_work = progress.weak_concepts or []

    # Aggregate concept scores from all assessments
    all_concept_scores: Dict[str, Dict] = {}
    for a in assessments:
        for concept, cs in (a.concepts_assessed or {}).items():
            if concept not in all_concept_scores:
                all_concept_scores[concept] = {"correct": 0, "total": 0}
            all_concept_scores[concept]["correct"] += cs.get("correct", 0)
            all_concept_scores[concept]["total"]   += cs.get("total", 1)

    concept_mastery = {}
    for concept, cs in all_concept_scores.items():
        pct = (cs["correct"] / cs["total"] * 100) if cs["total"] > 0 else 0
        concept_mastery[concept] = round(pct, 1)

    # Level history
    level_hist = db.query(models.LevelHistory).filter(
        models.LevelHistory.user_id == current_user.id,
        models.LevelHistory.topic_id == topic_id
    ).order_by(models.LevelHistory.created_at.asc()).all()

    level_timeline = [{
        "from": lh.from_level,
        "to": lh.to_level,
        "reason": lh.trigger,
        "score": lh.score_at_change,
        "date": lh.created_at.isoformat() if lh.created_at else None
    } for lh in level_hist]

    # Retention results
    retention_results = [{
        "score": rt.score,
        "date": rt.created_at.isoformat() if rt.created_at else None
    } for rt in retention_tests]

    # Overall learning status
    if improvement is not None:
        if improvement >= 30:
            learning_status = "significant_improvement"
        elif improvement >= 10:
            learning_status = "moderate_improvement"
        elif improvement >= 0:
            learning_status = "slight_improvement"
        else:
            learning_status = "needs_review"
    else:
        learning_status = "in_progress"

    # Store report
    report_data = {
        "topic": topic.name,
        "subject": topic.subject,
        "current_level": progress.current_level if progress else "beginner",
        "mastery_score": progress.mastery_score if progress else 0,
        "pretest_score": pretest_score,
        "posttest_score": posttest_score,
        "improvement_pct": improvement,
        "quiz_scores": quiz_scores,
        "concepts_mastered": concepts_mastered,
        "concepts_needing_work": concepts_needing_work,
        "concept_mastery": concept_mastery,
        "level_timeline": level_timeline,
        "retention_results": retention_results,
        "learning_status": learning_status,
        "total_quizzes": len(quiz_attempts),
        "total_assessments": len(assessments),
        "explain_again_requests": db.query(models.ExplainAgainRequest).filter(
            models.ExplainAgainRequest.user_id == current_user.id,
            models.ExplainAgainRequest.topic_id == topic_id
        ).count()
    }

    # Upsert learning report
    existing_report = db.query(models.LearningReport).filter(
        models.LearningReport.user_id == current_user.id,
        models.LearningReport.topic_id == topic_id
    ).first()

    if existing_report:
        existing_report.pretest_score = pretest_score
        existing_report.posttest_score = posttest_score
        existing_report.improvement_pct = improvement
        existing_report.concepts_mastered = concepts_mastered
        existing_report.concepts_needing_work = concepts_needing_work
        existing_report.report_data = report_data
    else:
        report = models.LearningReport(
            user_id=current_user.id,
            topic_id=topic_id,
            pretest_score=pretest_score,
            posttest_score=posttest_score,
            improvement_pct=improvement,
            concepts_mastered=concepts_mastered,
            concepts_needing_work=concepts_needing_work,
            report_data=report_data
        )
        db.add(report)
    db.commit()

    return report_data


@router.get("/summary/{topic_id}")
def get_proof_summary(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Quick summary for dashboard widgets."""
    progress = db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id,
        models.TopicProgress.topic_id == topic_id
    ).first()

    return {
        "pretest_score": progress.pretest_score if progress else None,
        "posttest_score": progress.posttest_score if progress else None,
        "improvement": (progress.posttest_score - progress.pretest_score)
            if progress and progress.pretest_score is not None and progress.posttest_score is not None
            else None,
        "current_level": progress.current_level if progress else "beginner",
        "mastery_score": progress.mastery_score if progress else 0,
        "weak_concepts": (progress.weak_concepts or [])[:5] if progress else [],
        "strong_concepts": (progress.strong_concepts or [])[:5] if progress else [],
    }
