from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from app import models, schemas, auth
from app.database import get_db

router = APIRouter(prefix="/api/topics", tags=["topics"])


@router.get("/", response_model=List[schemas.TopicOut])
def list_topics(
    subject: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    query = db.query(models.Topic)
    if subject:
        query = query.filter(models.Topic.subject == subject)
    return query.order_by(models.Topic.subject, models.Topic.order_index).all()


@router.get("/subjects")
def list_subjects(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    subjects = db.query(models.Topic.subject).distinct().all()
    return [s[0] for s in subjects]


@router.get("/{topic_id}", response_model=schemas.TopicOut)
def get_topic(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
    return topic


@router.get("/{topic_id}/progress")
def get_topic_progress(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    progress = db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id,
        models.TopicProgress.topic_id == topic_id
    ).first()

    if not progress:
        return {
            "topic_id": topic_id,
            "current_level": None,
            "mastery_score": 0,
            "total_questions_answered": 0,
            "total_correct": 0,
            "is_completed": False,
            "has_started": False
        }

    return {
        "topic_id": topic_id,
        "current_level": progress.current_level,
        "mastery_score": progress.mastery_score,
        "total_questions_answered": progress.total_questions_answered,
        "total_correct": progress.total_correct,
        "is_completed": progress.is_completed,
        "has_started": True
    }
