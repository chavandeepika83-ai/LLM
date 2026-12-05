"""
Feature 2: Explain Again Differently
Five explanation modes: simple | real_life | analogy | step_by_step | visual
Tracks which modes have been used to avoid repetition.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from app import models, auth
from app.database import get_db
from app.config import settings

router = APIRouter(prefix="/api/explain", tags=["explain_again"])

EXPLANATION_MODES = ["simple", "real_life", "analogy", "step_by_step", "visual"]

MODE_META = {
    "simple": {
        "label": "Simple Explanation",
        "icon": "🌱",
        "prompt_hint": "Explain using the simplest possible language. No jargon. Use very short sentences. Imagine explaining to a 10-year-old."
    },
    "real_life": {
        "label": "Real-Life Example",
        "icon": "🌍",
        "prompt_hint": "Connect the concept entirely to everyday real-world situations. Use concrete examples from daily life that any student can relate to."
    },
    "analogy": {
        "label": "Analogy-Based",
        "icon": "🔗",
        "prompt_hint": "Explain by comparing this concept to something completely familiar and unrelated. Use a vivid, memorable analogy."
    },
    "step_by_step": {
        "label": "Step-by-Step",
        "icon": "📋",
        "prompt_hint": "Break the concept into the smallest possible numbered steps. Each step should be one sentence. Show exactly what to do first, second, third, etc."
    },
    "visual": {
        "label": "Visual / Diagram",
        "icon": "🎨",
        "prompt_hint": "Create a visual explanation using ASCII diagrams, flowcharts, tables, or structured layouts. Use boxes, arrows, and symbols to show relationships."
    }
}

# ── Mock explanations per mode ───────────────────────────────────────────────
MOCK_MODE_EXPLANATIONS = {
    "simple": """
## 🌱 Simple Explanation

Let's keep this super easy!

**{topic}** in one sentence:
> It's about [the core idea] — nothing more, nothing less.

**What you need to remember:**
- Point 1: The most basic thing to know
- Point 2: Why it matters
- Point 3: What it does

That's it! Don't overcomplicate it. Start here and build up slowly.

*Still confused? Try the "Real-Life Example" mode — it might click better!*
""",
    "real_life": """
## 🌍 Real-Life Example

You already use **{topic}** in everyday life — you just didn't know it had a name!

**Scenario:** Imagine you're at a coffee shop...

You order a coffee (input), the barista makes it (process), and you drink it (output). That's exactly how **{topic}** works in real life!

**Another example:**
- When you use Google Maps to find a route — that's {topic} at work
- When your phone adjusts screen brightness automatically — {topic} in action
- When Netflix recommends a show — powered by {topic}

**The key insight:** Every time you see something take an input, transform it, and produce a useful output, you're seeing {topic} in action.

*Does this click? If not, try the "Analogy" mode for a different perspective!*
""",
    "analogy": """
## 🔗 Analogy-Based Explanation

Think of **{topic}** like a **kitchen recipe**:

| Recipe | {topic} |
|--------|---------|
| Ingredients | Input data |
| Instructions | Algorithm/Process |
| Finished dish | Output/Result |
| Chef | The system |

Just as a recipe tells a chef exactly what to do step by step, {topic} provides a systematic process to transform inputs into useful results.

**Another analogy — a vending machine:**
```
[You insert money] → [Choose item] → [Machine processes] → [Item comes out]
     Input              Selection          Process              Output
```
This is essentially how {topic} operates!

*If this still doesn't click, try "Step-by-Step" for a more procedural explanation.*
""",
    "step_by_step": """
## 📋 Step-by-Step Explanation

Let's break **{topic}** into the smallest possible steps:

**Step 1:** Understand what we start with
- Identify the given information
- Note what we know

**Step 2:** Identify what we need to find
- What is the question asking?
- What is the goal?

**Step 3:** Choose the right approach
- Which rule or formula applies here?
- What method should we use?

**Step 4:** Apply the method
- Work through it one piece at a time
- Don't skip steps!

**Step 5:** Verify your answer
- Does it make sense?
- Check it with a simple test

**Step 6:** Practice!
- Do 2-3 similar examples
- Each one will make the next easier

*Follow these steps every time and {topic} will become second nature!*
""",
    "visual": """
## 🎨 Visual Explanation

Here's **{topic}** shown visually:

```
┌─────────────────────────────────────────┐
│              {topic}                    │
│                                         │
│  INPUT ──────────► PROCESS ──────────► OUTPUT
│    │                  │                  │
│  "What              "How              "What
│  we have"          it works"         we get"
└─────────────────────────────────────────┘
```

**The relationship between parts:**
```
      Foundation
          │
          ▼
    Basic Concepts
     /           \\
    /             \\
Applications    Advanced Topics
    \\             /
     \\           /
      Mastery ✓
```

**When to use which approach:**
```
Score < 50%  → 🌱 Review basics
Score 50-80% → ⚡ Practice more
Score > 80%  → 🚀 Move to next level
```

*Visual learners: try drawing your own diagram after studying this!*
"""
}


class ExplainRequest(BaseModel):
    topic_id: int
    concept: Optional[str] = None
    requested_mode: Optional[str] = None   # specific mode, or None for auto-next
    session_id: Optional[int] = None
    feedback_on_last: Optional[bool] = None  # True = helpful, False = not helpful


class ExplainResponse(BaseModel):
    mode: str
    mode_label: str
    mode_icon: str
    explanation: str
    next_available_modes: list
    modes_used: list
    total_modes: int


async def _generate_explanation(topic_name: str, subject: str, level: str, mode: str) -> str:
    """Generate explanation using AI or fall back to mock."""
    if settings.AI_PROVIDER == "openai":
        try:
            from openai import AsyncOpenAI
            client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
            hint = MODE_META[mode]["prompt_hint"]
            level_desc = {"beginner": "simple, beginner", "intermediate": "moderate", "advanced": "advanced, rigorous"}.get(level, "moderate")
            prompt = f"""You are an expert tutor. Explain '{topic_name}' ({subject}) using this specific mode:

Mode: {MODE_META[mode]['label']}
Instructions: {hint}
Student level: {level_desc}

Format your response with markdown. Be thorough but focused on this specific explanation mode."""
            r = await client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[{"role": "user", "content": prompt}],
                max_tokens=600
            )
            return r.choices[0].message.content
        except Exception:
            pass
    elif settings.AI_PROVIDER == "watsonx":
        try:
            from ibm_watsonx_ai import APIClient, Credentials
            from ibm_watsonx_ai.foundation_models import ModelInference
            credentials = Credentials(url=settings.WATSONX_URL, api_key=settings.WATSONX_API_KEY)
            client = APIClient(credentials)
            model = ModelInference(model_id="ibm/granite-13b-instruct-v2", api_client=client, project_id=settings.WATSONX_PROJECT_ID)
            hint = MODE_META[mode]["prompt_hint"]
            prompt = f"Explain '{topic_name}' in {subject} for a {level} student. Mode: {hint}\n\nExplanation:"
            return model.generate_text(prompt=prompt, params={"max_new_tokens": 500})
        except Exception:
            pass
    # Mock fallback
    template = MOCK_MODE_EXPLANATIONS.get(mode, MOCK_MODE_EXPLANATIONS["simple"])
    return template.replace("{topic}", topic_name)


@router.post("/again", response_model=ExplainResponse)
async def explain_again(
    data: ExplainRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    topic = db.query(models.Topic).filter(models.Topic.id == data.topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    # Get user progress for level
    progress = db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == current_user.id,
        models.TopicProgress.topic_id == data.topic_id
    ).first()
    level = progress.current_level if progress else "beginner"

    # Get modes used for this topic (from session if provided)
    modes_used = []
    if data.session_id:
        session = db.query(models.LearningSession).filter(
            models.LearningSession.id == data.session_id,
            models.LearningSession.user_id == current_user.id
        ).first()
        if session:
            modes_used = list(session.explanation_modes_used or [])
            # Record feedback on last mode if provided
            if data.feedback_on_last is not None and modes_used:
                last_req = db.query(models.ExplainAgainRequest).filter(
                    models.ExplainAgainRequest.user_id == current_user.id,
                    models.ExplainAgainRequest.topic_id == data.topic_id
                ).order_by(models.ExplainAgainRequest.created_at.desc()).first()
                if last_req:
                    last_req.was_helpful = data.feedback_on_last
                    db.commit()

    # Choose next mode
    if data.requested_mode and data.requested_mode in EXPLANATION_MODES:
        chosen_mode = data.requested_mode
    else:
        # Pick next unused mode; if all used, cycle from start
        unused = [m for m in EXPLANATION_MODES if m not in modes_used]
        chosen_mode = unused[0] if unused else EXPLANATION_MODES[0]
        # For beginners start with simple, advanced start with analogy
        if not modes_used:
            chosen_mode = "simple" if level == "beginner" else "real_life" if level == "intermediate" else "analogy"

    # Generate explanation
    explanation = await _generate_explanation(topic.name, topic.subject, level, chosen_mode)

    # Persist: record mode used in session
    if data.session_id:
        session = db.query(models.LearningSession).filter(
            models.LearningSession.id == data.session_id
        ).first()
        if session:
            used = list(session.explanation_modes_used or [])
            if chosen_mode not in used:
                used.append(chosen_mode)
            session.explanation_modes_used = used

    # Record the explain-again request
    req_record = models.ExplainAgainRequest(
        user_id=current_user.id,
        topic_id=data.topic_id,
        concept=data.concept or topic.name,
        mode_used=chosen_mode,
        response_text=explanation[:500]
    )
    db.add(req_record)
    db.commit()

    if chosen_mode not in modes_used:
        modes_used.append(chosen_mode)

    remaining = [m for m in EXPLANATION_MODES if m not in modes_used]

    return ExplainResponse(
        mode=chosen_mode,
        mode_label=MODE_META[chosen_mode]["label"],
        mode_icon=MODE_META[chosen_mode]["icon"],
        explanation=explanation,
        next_available_modes=remaining,
        modes_used=modes_used,
        total_modes=len(EXPLANATION_MODES)
    )


@router.get("/modes")
def get_modes():
    """Return all available explanation modes."""
    return [
        {"id": m, "label": MODE_META[m]["label"], "icon": MODE_META[m]["icon"]}
        for m in EXPLANATION_MODES
    ]


@router.get("/history/{topic_id}")
def get_explain_history(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    history = db.query(models.ExplainAgainRequest).filter(
        models.ExplainAgainRequest.user_id == current_user.id,
        models.ExplainAgainRequest.topic_id == topic_id
    ).order_by(models.ExplainAgainRequest.created_at.desc()).limit(10).all()
    return [
        {"mode": h.mode_used, "concept": h.concept, "was_helpful": h.was_helpful,
         "created_at": h.created_at.isoformat() if h.created_at else None}
        for h in history
    ]
