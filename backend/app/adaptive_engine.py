"""
Adaptive Intelligence Engine — Feature 1 Core
Analyses student performance across all dimensions and drives:
  - Feature 1: Adaptive difficulty + explanation complexity
  - Feature 3: Weak concept detection + targeted question generation
  - Feature 5: Level promotion / demotion logic
"""
from typing import Dict, List, Optional, Tuple
from sqlalchemy.orm import Session
from app import models


# ── Thresholds ──────────────────────────────────────────────────────────────
PROMOTION_STREAK   = 3        # consecutive good quizzes (≥80%) → promote
DEMOTION_STREAK    = 3        # consecutive weak quizzes  (<50%) → demote
MASTERY_THRESHOLD  = 75.0     # mastery score % to consider a concept "strong"
WEAK_THRESHOLD     = 40.0     # mastery score % to flag concept as "weak"
TOPIC_COMPLETE_PCT = 85.0     # overall mastery score to mark topic complete

LEVELS = ["beginner", "intermediate", "advanced"]


# ── Difficulty mapping ───────────────────────────────────────────────────────
def level_to_difficulty(level: str) -> str:
    return {"beginner": "easy", "intermediate": "medium", "advanced": "hard"}.get(level, "medium")


def difficulty_to_level(diff: str) -> str:
    return {"easy": "beginner", "medium": "intermediate", "hard": "advanced"}.get(diff, "intermediate")


# ── Core adaptive analysis ───────────────────────────────────────────────────
def analyze_student_performance(
    db: Session,
    user_id: int,
    topic_id: int,
    recent_n_attempts: int = 5
) -> Dict:
    """
    Returns a rich performance profile used by all 5 features.
    """
    progress = db.query(models.TopicProgress).filter(
        models.TopicProgress.user_id == user_id,
        models.TopicProgress.topic_id == topic_id
    ).first()

    recent_attempts = db.query(models.QuizAttempt).filter(
        models.QuizAttempt.user_id == user_id,
        models.QuizAttempt.topic_id == topic_id
    ).order_by(models.QuizAttempt.created_at.desc()).limit(recent_n_attempts).all()

    # Aggregate concept scores from recent attempts
    concept_totals: Dict[str, List[int]] = {}  # concept -> [correct, total]
    for attempt in recent_attempts:
        for concept, score in (attempt.concept_scores or {}).items():
            if concept not in concept_totals:
                concept_totals[concept] = [0, 0]
            concept_totals[concept][0] += score.get("correct", 0)
            concept_totals[concept][1] += score.get("total", 1)

    weak_concepts   = []
    strong_concepts = []
    for concept, (correct, total) in concept_totals.items():
        pct = (correct / total * 100) if total > 0 else 0
        if pct < WEAK_THRESHOLD:
            weak_concepts.append(concept)
        elif pct >= MASTERY_THRESHOLD:
            strong_concepts.append(concept)

    # Recent score trend
    scores = [a.score for a in recent_attempts]
    avg_recent = sum(scores) / len(scores) if scores else 0
    improving = len(scores) >= 2 and scores[0] > scores[-1]  # newest > oldest

    current_level = progress.current_level if progress else "beginner"
    mastery = progress.mastery_score if progress else 0.0

    # Recommended next difficulty
    correct_streak   = progress.correct_streak   if progress else 0
    incorrect_streak = progress.incorrect_streak if progress else 0

    if correct_streak >= PROMOTION_STREAK:
        recommended_difficulty = "harder"
    elif incorrect_streak >= DEMOTION_STREAK:
        recommended_difficulty = "easier"
    else:
        recommended_difficulty = "same"

    return {
        "user_id": user_id,
        "topic_id": topic_id,
        "current_level": current_level,
        "mastery_score": mastery,
        "correct_streak": correct_streak,
        "incorrect_streak": incorrect_streak,
        "avg_recent_score": round(avg_recent, 1),
        "is_improving": improving,
        "weak_concepts": weak_concepts,
        "strong_concepts": strong_concepts,
        "recommended_difficulty": recommended_difficulty,
        "total_questions_answered": progress.total_questions_answered if progress else 0,
        "pretest_score": progress.pretest_score if progress else None,
        "posttest_score": progress.posttest_score if progress else None,
    }


# ── Level progression logic (Feature 5) ─────────────────────────────────────
def compute_new_level(
    current_level: str,
    correct_streak: int,
    incorrect_streak: int,
    mastery_score: float
) -> Tuple[str, Optional[str]]:
    """
    Returns (new_level, change_reason).
    change_reason is None if level did not change.
    """
    idx = LEVELS.index(current_level) if current_level in LEVELS else 0

    # Promote: streak OR high mastery
    if (correct_streak >= PROMOTION_STREAK or mastery_score >= 88) and idx < len(LEVELS) - 1:
        return LEVELS[idx + 1], f"Promoted after {correct_streak} consecutive good quiz scores (mastery {mastery_score:.0f}%)"

    # Demote: too many failures AND mastery is low
    if incorrect_streak >= DEMOTION_STREAK and mastery_score < 40 and idx > 0:
        return LEVELS[idx - 1], f"Difficulty reduced after {incorrect_streak} consecutive low scores to build a stronger foundation"

    return current_level, None


def record_level_change(
    db: Session,
    user_id: int,
    topic_id: int,
    from_level: str,
    to_level: str,
    trigger: str,
    score: float,
    streak: int
):
    history = models.LevelHistory(
        user_id=user_id,
        topic_id=topic_id,
        from_level=from_level,
        to_level=to_level,
        trigger=trigger,
        score_at_change=score,
        correct_streak_at_change=streak
    )
    db.add(history)


# ── Weak concept updater (Feature 3) ─────────────────────────────────────────
def update_weak_concepts(
    db: Session,
    progress: models.TopicProgress,
    question_results: List[Dict],
    questions: List[models.Question]
):
    """Update weak/strong concept lists based on latest quiz results."""
    q_map = {q.id: q for q in questions}
    incorrect_tags: Dict[str, int] = {}
    correct_tags:   Dict[str, int] = {}

    for qr in question_results:
        q = q_map.get(qr.get("question_id"))
        if not q:
            continue
        tags = q.weak_concept_tags or q.tags or []
        if qr.get("is_correct"):
            for t in tags:
                correct_tags[t] = correct_tags.get(t, 0) + 1
        else:
            for t in tags:
                incorrect_tags[t] = incorrect_tags.get(t, 0) + 1

    weak   = set(progress.weak_concepts   or [])
    strong = set(progress.strong_concepts or [])

    for tag in incorrect_tags:
        weak.add(tag)
        strong.discard(tag)
    for tag in correct_tags:
        if tag not in incorrect_tags:
            strong.add(tag)
            weak.discard(tag)

    progress.weak_concepts   = list(weak)
    progress.strong_concepts = list(strong)


# ── Question deduplication (Feature 3) ───────────────────────────────────────
def select_unseen_questions(
    db: Session,
    topic_id: int,
    difficulty: str,
    seen_ids: List[int],
    count: int,
    prioritize_weak_concepts: List[str] = None
) -> List[models.Question]:
    """
    Selects questions the student hasn't seen recently.
    Prioritises questions targeting weak concepts when provided.
    """
    all_q = db.query(models.Question).filter(
        models.Question.topic_id == topic_id,
        models.Question.difficulty == difficulty
    ).all()

    if not all_q:
        return []

    unseen   = [q for q in all_q if q.id not in seen_ids]
    seen_set = [q for q in all_q if q.id in seen_ids]

    # Prioritise weak-concept questions
    if prioritize_weak_concepts:
        def weak_score(q):
            tags = set(q.weak_concept_tags or q.tags or [])
            return len(tags.intersection(set(prioritize_weak_concepts)))
        unseen.sort(key=weak_score, reverse=True)

    selected = unseen[:count]

    # Pad with seen questions if necessary
    if len(selected) < count:
        import random
        needed = count - len(selected)
        seen_set_shuffled = seen_set.copy()
        random.shuffle(seen_set_shuffled)
        selected += seen_set_shuffled[:needed]

    return selected[:count]


# ── Explanation complexity selector (Feature 1) ──────────────────────────────
def get_explanation_params(profile: Dict) -> Dict:
    """
    Returns parameters that drive how the AI explanation should be framed.
    """
    level = profile["current_level"]
    mastery = profile["mastery_score"]
    improving = profile["is_improving"]
    weak = profile["weak_concepts"]

    if level == "beginner":
        complexity = "very_simple"
        approach = "analogy_first"
        include_hints = True
        step_by_step = True
    elif level == "intermediate":
        complexity = "moderate"
        approach = "example_based"
        include_hints = mastery < 60
        step_by_step = mastery < 55
    else:
        complexity = "rigorous"
        approach = "analytical"
        include_hints = False
        step_by_step = False

    return {
        "level": level,
        "complexity": complexity,
        "approach": approach,
        "include_hints": include_hints,
        "step_by_step": step_by_step,
        "focus_concepts": weak[:3],   # top 3 weak concepts to address
        "is_improving": improving,
    }
