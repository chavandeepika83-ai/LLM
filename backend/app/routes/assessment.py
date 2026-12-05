from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import random
from app import models, schemas, auth
from app.database import get_db
from app.ai_service import get_ai_questions

router = APIRouter(prefix="/api/assessment", tags=["assessment"])


def _determine_level(score: float) -> str:
    if score >= 80:
        return "advanced"
    elif score >= 50:
        return "intermediate"
    else:
        return "beginner"


def _get_knowledge_gaps(score: float, level: str) -> List[str]:
    if level == "beginner":
        return ["Foundational concepts need reinforcement", "Basic terminology not fully grasped", "Core principles require review"]
    elif level == "intermediate":
        return ["Some advanced applications are unclear", "Complex problem solving needs practice"]
    else:
        return ["Edge cases and optimization strategies to explore"]


def _get_recommendations(level: str) -> List[str]:
    if level == "beginner":
        return ["Start with basic definitions", "Use visual examples and diagrams", "Practice with simple exercises", "Take it step by step"]
    elif level == "intermediate":
        return ["Work on applied problems", "Connect concepts to real-world scenarios", "Gradually increase problem complexity"]
    else:
        return ["Tackle advanced problem sets", "Explore theoretical underpinnings", "Work on optimization and edge cases", "Consider research-level applications"]


@router.get("/{topic_id}/questions")
async def get_assessment_questions(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    # Get mix of difficulties for initial assessment
    questions = []
    for diff in ["easy", "medium", "hard"]:
        q_list = db.query(models.Question).filter(
            models.Question.topic_id == topic_id,
            models.Question.difficulty == diff
        ).all()
        if q_list:
            count = 2 if diff == "easy" else 2 if diff == "medium" else 1
            sampled = random.sample(q_list, min(count, len(q_list)))
            questions.extend(sampled)

    # Pad to at least 5 questions if needed
    if len(questions) < 5:
        all_q = db.query(models.Question).filter(models.Question.topic_id == topic_id).all()
        questions = random.sample(all_q, min(5, len(all_q))) if all_q else []

    # If still none, generate via AI
    if not questions:
        ai_questions = await get_ai_questions(topic_id, topic.name, topic.subject, "medium", 5)
        return [{"id": i + 9000, "text": q["text"], "options": q["options"], "difficulty": q.get("difficulty", "medium")} for i, q in enumerate(ai_questions)]

    random.shuffle(questions)
    return [{"id": q.id, "text": q.text, "options": q.options, "difficulty": q.difficulty} for q in questions[:8]]


@router.post("/submit", response_model=schemas.AssessmentResult)
def submit_assessment(
    data: schemas.SubmitAssessment,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    if not data.question_ids:
        raise HTTPException(status_code=400, detail="No questions provided")

    correct = 0
    total = len(data.question_ids)

    for q_id, answer in zip(data.question_ids, data.answers):
        if q_id >= 9000:  # AI-generated question IDs
            # For AI questions, treat as correct if answer is 0 (they always have correct_answer=0)
            if answer == 0:
                correct += 1
        else:
            question = db.query(models.Question).filter(models.Question.id == q_id).first()
            if question and question.correct_answer == answer:
                correct += 1

    score = (correct / total) * 100 if total > 0 else 0
    level = _determine_level(score)

    # Store assessment
    assessment = models.Assessment(
        user_id=current_user.id,
        topic_id=data.topic_id,
        assessment_type=data.assessment_type,
        score=score,
        total_questions=total,
        correct_answers=correct,
        answers=data.answers,
        determined_level=level
    )
    db.add(assessment)

    # Create or update topic progress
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
    elif data.assessment_type == "initial":
        progress.current_level = level
        progress.mastery_score = score

    db.commit()

    return schemas.AssessmentResult(
        score=score,
        correct_answers=correct,
        total_questions=total,
        determined_level=level,
        knowledge_gaps=_get_knowledge_gaps(score, level),
        recommendations=_get_recommendations(level)
    )
