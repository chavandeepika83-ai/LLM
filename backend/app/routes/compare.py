from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app import models, auth
from app.database import get_db
from app.ai_service import get_ai_explanation, get_ai_questions

router = APIRouter(prefix="/api/compare", tags=["comparison"])

COMPARISON_DATA = {
    "advanced": {
        "name": "Alex (Advanced Learner)",
        "level": "Advanced",
        "characteristics": [
            "Strong foundational knowledge",
            "Quick pattern recognition",
            "Seeks deeper understanding",
            "Comfortable with abstraction"
        ],
        "learning_approach": "Challenge-based with complex problem solving",
        "question_type": "Analysis and optimization",
        "example_style": "Real-world complex scenarios"
    },
    "beginner": {
        "name": "Sam (Beginner Learner)",
        "level": "Beginner",
        "characteristics": [
            "Building foundational knowledge",
            "Needs step-by-step guidance",
            "Benefits from concrete examples",
            "Requires positive reinforcement"
        ],
        "learning_approach": "Scaffolded with visual aids and simple examples",
        "question_type": "Basic recall and understanding",
        "example_style": "Everyday analogies and simple scenarios"
    }
}


@router.get("/{topic_id}")
async def compare_students(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    topic = db.query(models.Topic).filter(models.Topic.id == topic_id).first()
    if not topic:
        return {"error": "Topic not found"}

    advanced_explanation = await get_ai_explanation(topic.name, topic.subject, "advanced")
    beginner_explanation = await get_ai_explanation(topic.name, topic.subject, "beginner")

    advanced_questions = await get_ai_questions(topic_id, topic.name, topic.subject, "hard", 2)
    beginner_questions = await get_ai_questions(topic_id, topic.name, topic.subject, "easy", 2)

    return {
        "topic": {"id": topic.id, "name": topic.name, "subject": topic.subject},
        "advanced": {
            **COMPARISON_DATA["advanced"],
            "explanation": advanced_explanation,
            "sample_questions": advanced_questions,
            "hints": [],
            "next_steps": [
                "Tackle optimization problems",
                "Explore theoretical proofs",
                "Work on edge cases",
                "Build real-world projects"
            ]
        },
        "beginner": {
            **COMPARISON_DATA["beginner"],
            "explanation": beginner_explanation,
            "sample_questions": beginner_questions,
            "hints": [
                "Take it one step at a time",
                "Draw diagrams to visualize",
                "Use real-world examples",
                "Ask questions freely"
            ],
            "next_steps": [
                "Master basic terminology",
                "Practice with simple examples",
                "Build confidence step by step",
                "Celebrate small wins!"
            ]
        }
    }
