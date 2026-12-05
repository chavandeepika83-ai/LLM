from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app import models, schemas, auth
from app.database import get_db
from app.ai_service import get_ai_chat_response, get_ai_explanation

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("/message", response_model=schemas.ChatResponse)
async def chat_message(
    data: schemas.ChatMessage,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    topic = db.query(models.Topic).filter(models.Topic.id == data.topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    progress = db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id,
        models.TopicProgress.topic_id == data.topic_id
    ).first()
    level = progress.current_level if progress else "beginner"

    # Get session history
    history = []
    if data.session_id:
        session = db.query(models.LearningSession).filter(
            models.LearningSession.id == data.session_id,
            models.LearningSession.user_id == current_user.id
        ).first()
        if session and session.chat_messages:
            history = session.chat_messages[-8:]  # last 8 messages

    result = await get_ai_chat_response(
        message=data.message,
        topic=topic.name,
        subject=topic.subject,
        level=level,
        history=history
    )

    # Save to session if provided
    if data.session_id:
        session = db.query(models.LearningSession).filter(
            models.LearningSession.id == data.session_id
        ).first()
        if session:
            msgs = list(session.chat_messages or [])
            msgs.append({"role": "user", "content": data.message})
            msgs.append({"role": "assistant", "content": result["response"]})
            session.chat_messages = msgs
            db.commit()

    return schemas.ChatResponse(
        response=result["response"],
        suggested_questions=result.get("suggested_questions", [])
    )


@router.get("/explanation/{topic_id}")
async def get_explanation(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    progress = db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id,
        models.TopicProgress.topic_id == topic_id
    ).first()
    level = progress.current_level if progress else "beginner"

    explanation = await get_ai_explanation(
        topic=topic.name,
        subject=topic.subject,
        level=level
    )
    return {"explanation": explanation, "level": level, "topic": topic.name}


@router.post("/session/start")
def start_session(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    session = models.LearningSession(
        user_id=current_user.id,
        topic_id=topic_id,
        chat_messages=[]
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return {"session_id": session.id}
