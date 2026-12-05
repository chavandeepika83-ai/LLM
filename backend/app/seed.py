"""
Seed data: Creates initial topics, questions, and demo student accounts.
"""
from sqlalchemy.orm import Session
from app.models import User, Topic, Question, TopicProgress, Assessment, QuizAttempt
from app.auth import get_password_hash
import json

TOPICS = [
    {"subject": "Mathematics", "name": "Algebra", "description": "Variables, equations, and algebraic reasoning", "order_index": 1},
    {"subject": "Mathematics", "name": "Geometry", "description": "Shapes, angles, and spatial reasoning", "order_index": 2},
    {"subject": "Mathematics", "name": "Calculus", "description": "Derivatives, integrals, and limits", "order_index": 3},
    {"subject": "Computer Science", "name": "Python Programming", "description": "Learn Python from basics to advanced", "order_index": 1},
    {"subject": "Computer Science", "name": "Data Structures", "description": "Arrays, trees, graphs, and algorithms", "order_index": 2},
    {"subject": "Computer Science", "name": "Web Development", "description": "HTML, CSS, JavaScript, and frameworks", "order_index": 3},
    {"subject": "Physics", "name": "Mechanics", "description": "Forces, motion, and Newton's laws", "order_index": 1},
    {"subject": "Physics", "name": "Thermodynamics", "description": "Heat, energy, and thermodynamic laws", "order_index": 2},
    {"subject": "Chemistry", "name": "Atomic Structure", "description": "Atoms, electrons, and the periodic table", "order_index": 1},
    {"subject": "Chemistry", "name": "Chemical Reactions", "description": "Balancing equations and reaction types", "order_index": 2},
    {"subject": "Biology", "name": "Cell Biology", "description": "Cell structure, function, and division", "order_index": 1},
    {"subject": "Biology", "name": "Genetics", "description": "DNA, heredity, and genetic principles", "order_index": 2},
]

SAMPLE_QUESTIONS = {
    "Algebra": [
        {"text": "What does 'x' represent in an algebraic equation?", "options": ["An unknown value", "Always 10", "A fixed constant", "Just the letter x"], "correct_answer": 0, "explanation": "In algebra, x (or any letter) represents an unknown value.", "difficulty": "easy"},
        {"text": "Solve: x + 5 = 10. What is x?", "options": ["5", "15", "2", "50"], "correct_answer": 0, "explanation": "Subtract 5 from both sides: x = 10 - 5 = 5", "difficulty": "easy"},
        {"text": "Solve for x: 3x - 7 = 14", "options": ["7", "3", "21", "2.3"], "correct_answer": 0, "explanation": "3x = 21, x = 7", "difficulty": "medium"},
        {"text": "What is the slope-intercept form?", "options": ["y = mx + b", "ax² + bx + c = 0", "y = x²", "ax + by = c"], "correct_answer": 0, "explanation": "y = mx + b where m is slope and b is y-intercept.", "difficulty": "medium"},
        {"text": "Find x: x² - 5x + 6 = 0", "options": ["x=2 and x=3", "x=-2 and x=-3", "x=1 and x=6", "x=5 and x=1"], "correct_answer": 0, "explanation": "Factor: (x-2)(x-3) = 0", "difficulty": "hard"},
        {"text": "If f(x)=2x²-3x+1, what is f'(x)?", "options": ["4x-3", "2x-3", "4x²-3", "x²-3x"], "correct_answer": 0, "explanation": "Power rule: f'(x) = 4x - 3", "difficulty": "hard"},
    ],
    "Python Programming": [
        {"text": "How do you print 'Hello World' in Python?", "options": ["print('Hello World')", "echo 'Hello World'", "console.log('Hello World')", "printf('Hello World')"], "correct_answer": 0, "explanation": "Python uses print() function.", "difficulty": "easy"},
        {"text": "What symbol starts a comment in Python?", "options": ["#", "//", "/*", "--"], "correct_answer": 0, "explanation": "# starts a comment in Python.", "difficulty": "easy"},
        {"text": "What is the output of print(type([1,2,3]))?", "options": ["<class 'list'>", "<class 'tuple'>", "<class 'array'>", "<class 'dict'>"], "correct_answer": 0, "explanation": "[1,2,3] is a list.", "difficulty": "medium"},
        {"text": "What does 'def' do in Python?", "options": ["Defines a function", "Declares a variable", "Creates a class", "Imports a module"], "correct_answer": 0, "explanation": "'def' defines a function.", "difficulty": "medium"},
        {"text": "Time complexity of Python list.sort()?", "options": ["O(n log n)", "O(n²)", "O(n)", "O(log n)"], "correct_answer": 0, "explanation": "Python uses Timsort: O(n log n)", "difficulty": "hard"},
        {"text": "Output of [x**2 for x in range(5) if x%2==0]?", "options": ["[0,4,16]", "[0,1,4,9,16]", "[4,16]", "[0,4]"], "correct_answer": 0, "explanation": "Even numbers from 0-4 are 0,2,4; squared: 0,4,16", "difficulty": "hard"},
    ],
    "Mechanics": [
        {"text": "What is Newton's First Law?", "options": ["Objects stay at rest unless a force acts", "F=ma", "Equal and opposite reactions", "Energy conservation"], "correct_answer": 0, "explanation": "Law of Inertia: objects maintain state unless a net force acts.", "difficulty": "easy"},
        {"text": "SI unit of force?", "options": ["Newton (N)", "Joule (J)", "Watt (W)", "Pascal (Pa)"], "correct_answer": 0, "explanation": "Force is measured in Newtons (N).", "difficulty": "easy"},
        {"text": "Car goes from 0 to 60 m/s in 10s. Acceleration?", "options": ["6 m/s²", "600 m/s²", "0.6 m/s²", "60 m/s²"], "correct_answer": 0, "explanation": "a = Δv/Δt = 60/10 = 6 m/s²", "difficulty": "medium"},
        {"text": "Maximum range of a projectile?", "options": ["v₀²/g", "v₀²/(2g)", "2v₀²/g", "v₀/g"], "correct_answer": 0, "explanation": "At 45°: R = v₀²sin(90°)/g = v₀²/g", "difficulty": "hard"},
    ]
}

DEMO_USERS = [
    {
        "name": "Alex (Advanced Learner)",
        "email": "alex@demo.com",
        "password": "demo123",
        "avatar_color": "#6366f1",
        "total_points": 850,
        "badges": ["fast_learner", "quiz_master", "week_streak"],
    },
    {
        "name": "Sam (Beginner Learner)",
        "email": "sam@demo.com",
        "password": "demo123",
        "avatar_color": "#10b981",
        "total_points": 120,
        "badges": ["first_quiz"],
    }
]


def seed_database(db: Session):
    # Only seed if empty
    if db.query(Topic).count() > 0:
        return

    # Create topics
    topic_map = {}
    for t in TOPICS:
        topic = Topic(**t)
        db.add(topic)
        db.flush()
        topic_map[t["name"]] = topic.id

    # Create questions
    for topic_name, questions in SAMPLE_QUESTIONS.items():
        tid = topic_map.get(topic_name)
        if not tid:
            continue
        for q in questions:
            question = Question(
                topic_id=tid,
                text=q["text"],
                options=q["options"],
                correct_answer=q["correct_answer"],
                explanation=q["explanation"],
                difficulty=q["difficulty"],
                is_ai_generated=False
            )
            db.add(question)

    # Create demo users
    for u in DEMO_USERS:
        user = User(
            name=u["name"],
            email=u["email"],
            hashed_password=get_password_hash(u["password"]),
            avatar_color=u["avatar_color"],
            total_points=u["total_points"],
            badges=u["badges"]
        )
        db.add(user)
        db.flush()

        # Alex gets advanced progress on Python and Algebra
        if "Advanced" in u["name"]:
            for tname in ["Python Programming", "Algebra"]:
                tid = topic_map.get(tname)
                if tid:
                    tp = TopicProgress(
                        user_id=user.id, topic_id=tid,
                        current_level="advanced", mastery_score=88.0,
                        correct_streak=5, total_questions_answered=25,
                        total_correct=22, is_completed=False
                    )
                    db.add(tp)
        # Sam gets beginner progress
        else:
            tid = topic_map.get("Python Programming")
            if tid:
                tp = TopicProgress(
                    user_id=user.id, topic_id=tid,
                    current_level="beginner", mastery_score=35.0,
                    correct_streak=1, total_questions_answered=8,
                    total_correct=3, is_completed=False
                )
                db.add(tp)

    db.commit()
