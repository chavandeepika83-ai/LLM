from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import random
from app import models, schemas, auth
from app.database import get_db
from app.ai_service import get_ai_questions

router = APIRouter(prefix="/api/quiz", tags=["quiz"])

POINTS_TABLE = {"easy": 5, "medium": 10, "hard": 20}
BADGES = {
    100: "perfect_score",
    80: "quiz_master",
    60: "good_effort",
}


def _new_level(current: str, correct_streak: int, incorrect_streak: int) -> str:
    levels = ["beginner", "intermediate", "advanced"]
    idx = levels.index(current)
    if correct_streak >= 3 and idx < 2:
        return levels[idx + 1]
    if incorrect_streak >= 3 and idx > 0:
        return levels[idx - 1]
    return current


@router.get("/{topic_id}/questions")
async def get_quiz_questions(
    topic_id: int,
    difficulty: str = "medium",
    count: int = 5,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    # Get user's current level for adaptive difficulty
    progress = db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id,
        models.TopicProgress.topic_id == topic_id
    ).first()

    actual_difficulty = difficulty
    if progress and difficulty == "adaptive":
        actual_difficulty = progress.current_level
        actual_difficulty = "easy" if actual_difficulty == "beginner" else "medium" if actual_difficulty == "intermediate" else "hard"

    db_questions = db.query(models.Question).filter(
        models.Question.topic_id == topic_id,
        models.Question.difficulty == actual_difficulty
    ).all()

    result = []
    if db_questions:
        selected = random.sample(db_questions, min(count, len(db_questions)))
        for q in selected:
            hint = None
            if progress and progress.current_level == "beginner":
                hint = q.explanation[:80] + "..." if q.explanation and len(q.explanation) > 80 else q.explanation
            result.append({
                "id": q.id,
                "text": q.text,
                "options": q.options,
                "difficulty": q.difficulty,
                "hint": hint,
                "explanation": q.explanation
            })
    else:
        # AI-generated questions
        ai_q = await get_ai_questions(topic_id, topic.name, topic.subject, actual_difficulty, count)
        result = [{"id": i + 9000, **q} for i, q in enumerate(ai_q)]

    return result


@router.post("/submit", response_model=schemas.QuizResult)
async def submit_quiz(
    data: schemas.SubmitQuiz,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    correct = 0
    total = len(data.question_ids)
    question_results = []

    for q_id, answer in zip(data.question_ids, data.answers):
        if q_id >= 9000:
            is_correct = answer == 0
        else:
            q = db.query(models.Question).filter(models.Question.id == q_id).first()
            is_correct = q and q.correct_answer == answer
            explanation = q.explanation if q else ""
            question_results.append({
                "question_id": q_id,
                "is_correct": is_correct,
                "correct_answer": q.correct_answer if q else 0,
                "explanation": explanation
            })
            if is_correct:
                correct += 1
            continue

        question_results.append({"question_id": q_id, "is_correct": is_correct, "correct_answer": 0, "explanation": ""})
        if is_correct:
            correct += 1

    score = (correct / total) * 100 if total > 0 else 0
    points = int((score / 100) * POINTS_TABLE.get(data.difficulty_level, 10) * total)

    # Update progress
    progress = db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id,
        models.TopicProgress.topic_id == data.topic_id
    ).first()

    new_level = data.difficulty_level
    if progress:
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

        new_level = _new_level(progress.current_level, progress.correct_streak, progress.incorrect_streak)
        progress.current_level = new_level
    else:
        level = "beginner" if score < 50 else "intermediate" if score < 80 else "advanced"
        progress = models.TopicProgress(
            user_id=current_user.id,
            topic_id=data.topic_id,
            current_level=level,
            mastery_score=score,
            correct_streak=1 if score >= 80 else 0,
            total_questions_answered=total,
            total_correct=correct
        )
        db.add(progress)
        new_level = level

    # Award points and check badges
    current_user.total_points += points
    new_badges = []
    for threshold, badge in BADGES.items():
        if score >= threshold and badge not in (current_user.badges or []):
            new_badges.append(badge)
    if new_badges:
        current_user.badges = list(current_user.badges or []) + new_badges

    # Save quiz attempt
    attempt = models.QuizAttempt(
        user_id=current_user.id,
        topic_id=data.topic_id,
        score=score,
        total_questions=total,
        correct_answers=correct,
        difficulty_level=data.difficulty_level,
        points_earned=points
    )
    db.add(attempt)
    db.commit()

    if score >= 80:
        feedback = f"Excellent work! You scored {score:.0f}%. You're advancing to a higher level!"
    elif score >= 60:
        feedback = f"Good job! You scored {score:.0f}%. Keep practicing to reach the next level."
    else:
        feedback = f"You scored {score:.0f}%. Don't give up — let's review the concepts and try again!"

    return schemas.QuizResult(
        score=score,
        correct_answers=correct,
        total_questions=total,
        new_level=new_level,
        points_earned=points,
        feedback=feedback,
        question_results=question_results
    )
