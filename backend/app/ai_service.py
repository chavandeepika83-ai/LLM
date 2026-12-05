"""
AI Service: Handles LLM calls for explanations, question generation, and chat.
Supports IBM watsonx.ai, OpenAI, or a mock mode for local development.
"""
import json
import random
from typing import List, Dict, Optional
from app.config import settings


MOCK_EXPLANATIONS = {
    "beginner": {
        "default": """
Let me explain this in a simple way! Think of it like building with LEGO bricks — 
you start with the basic pieces before making something complex.

**Key Points (Simple Version):**
1. **What it is**: This is a fundamental concept that forms the building block of this topic.
2. **Why it matters**: Understanding this helps you solve everyday problems.
3. **A simple example**: Imagine you have 5 apples and give away 2 — you now have 3. That's the core idea!

**Remember:**
- Take it one step at a time
- It's okay to make mistakes — that's how we learn
- Ask questions whenever you're unsure!

Would you like me to explain any part again with different examples?
""",
        "math": """
Let's make math easy and fun! 

**Simple Explanation:**
Think of numbers as your friends. When we add, we're combining friends into a group.
When we subtract, some friends go home.

**Step-by-Step Example:**
- Start with 10
- Subtract 4 → Think "10 friends, 4 go home"
- You're left with 6!

**Practice Tip:** Use your fingers or draw pictures — it really helps!

Try this: If you have 8 cookies and eat 3, how many are left?
""",
        "science": """
Science is all about asking "Why?" and "How?" — just like you do every day!

**Let's Explore Together:**
Imagine you drop a ball — it falls down, right? That's gravity at work!

**The Big Idea (Simple Version):**
- Everything around us follows rules (we call these "laws of nature")
- Scientists study these rules by doing experiments
- You can be a scientist too — just observe and ask questions!

**Fun Fact:** Did you know that the sky looks blue because of how light bounces? Cool, right?
"""
    },
    "intermediate": {
        "default": """
Now that you understand the basics, let's go a level deeper!

**Core Concepts:**
This topic connects several ideas you already know. Here's how they fit together:

1. **Foundation**: The basic principle (which you already understand)
2. **Application**: How we use this in real problems
3. **Connections**: How this relates to other concepts

**Worked Example:**
Let's walk through a problem step by step:
- **Step 1**: Identify what we know
- **Step 2**: Determine what we need to find
- **Step 3**: Choose the right approach
- **Step 4**: Solve and verify

**Key Formula/Rule to Remember:**
The core relationship is: Input → Process → Output

What aspect would you like to explore further?
"""
    },
    "advanced": {
        "default": """
Excellent! You're ready for the advanced material. Let's dive deep.

**Advanced Analysis:**
This topic has significant depth and real-world implications. Let's analyze it rigorously.

**Theoretical Framework:**
The underlying principle involves a multi-step reasoning process:
1. **Abstraction**: Identifying the generalizable pattern
2. **Formalization**: Expressing it mathematically/logically
3. **Application**: Deploying it in complex scenarios
4. **Optimization**: Finding the most efficient approach

**Complex Example:**
Consider a real-world scenario where multiple variables interact:
- Variable A influences Variable B through mechanism X
- Variable B feeds back into A, creating a dynamic system
- Optimal solutions require balancing competing constraints

**Critical Thinking Challenge:**
What happens when the standard approach breaks down? Under what conditions does the conventional wisdom fail?

**Further Exploration:**
Research papers, edge cases, and advanced problem sets await. What specific aspect would you like to analyze?
"""
    }
}

MOCK_QUESTIONS = {
    "easy": [
        {
            "text": "What is the most basic definition of this concept?",
            "options": ["The fundamental principle", "A complex theorem", "An advanced formula", "None of the above"],
            "correct_answer": 0,
            "difficulty": "easy",
            "explanation": "The fundamental principle is always the starting point for understanding any topic.",
            "hint": "Think about the simplest version of this idea."
        },
        {
            "text": "Which of the following is a simple example of this concept?",
            "options": ["An everyday situation you can observe", "A complex mathematical derivation", "An advanced research topic", "A theoretical abstraction"],
            "correct_answer": 0,
            "difficulty": "easy",
            "explanation": "Real-world everyday examples help us connect abstract ideas to things we know.",
            "hint": "Look for something you might see in daily life."
        },
        {
            "text": "What is the first step when approaching a basic problem in this topic?",
            "options": ["Understand what is being asked", "Jump to the most complex solution", "Skip the problem entirely", "Guess randomly"],
            "correct_answer": 0,
            "difficulty": "easy",
            "explanation": "Understanding the problem is always the first critical step.",
            "hint": "Before solving, what do you need to do?"
        }
    ],
    "medium": [
        {
            "text": "How does this concept apply to solve intermediate-level problems?",
            "options": [
                "By connecting the foundational principle to the specific scenario",
                "By memorizing formulas without understanding",
                "By always using the most complex method available",
                "By ignoring the underlying theory"
            ],
            "correct_answer": 0,
            "difficulty": "medium",
            "explanation": "Connecting foundational principles to specific scenarios is the hallmark of intermediate understanding.",
            "hint": "Think about how the basics scale up."
        },
        {
            "text": "What distinguishes a correct application from an incorrect one at this level?",
            "options": [
                "Understanding the conditions under which the method works",
                "Using the longest solution possible",
                "Avoiding all formulas",
                "Only applying it to trivial cases"
            ],
            "correct_answer": 0,
            "difficulty": "medium",
            "explanation": "Understanding the domain of applicability is crucial for correct use.",
            "hint": "Consider when this method is valid vs. invalid."
        }
    ],
    "hard": [
        {
            "text": "In a complex scenario with multiple interacting variables, which approach yields the optimal solution?",
            "options": [
                "Systematic analysis of variable interactions followed by constrained optimization",
                "Applying the simplest formula regardless of context",
                "Ignoring secondary variables for simplicity",
                "Using trial and error without theoretical basis"
            ],
            "correct_answer": 0,
            "difficulty": "hard",
            "explanation": "Complex problems require systematic analysis and understanding of variable interactions for optimal solutions.",
            "hint": "Consider all variables and their relationships before optimizing."
        },
        {
            "text": "What is the theoretical limitation of the standard approach to this topic?",
            "options": [
                "It assumes idealized conditions that may not hold in edge cases",
                "It is always perfect in all scenarios",
                "It never applies to real-world problems",
                "It only works for beginners"
            ],
            "correct_answer": 0,
            "difficulty": "hard",
            "explanation": "Every model or approach has limitations — understanding them demonstrates advanced mastery.",
            "hint": "Think about when the standard method might break down."
        }
    ]
}

SUBJECT_TOPIC_QUESTIONS = {
    "Mathematics": {
        "Algebra": {
            "easy": [
                {"text": "What does 'x' represent in an algebraic equation?", "options": ["An unknown value", "Always the number 10", "A fixed constant", "The letter x only"], "correct_answer": 0, "explanation": "In algebra, 'x' (or any letter) represents an unknown value we want to find.", "hint": "What are we trying to find in an equation?"},
                {"text": "Solve: x + 5 = 10. What is x?", "options": ["5", "15", "2", "50"], "correct_answer": 0, "explanation": "Subtract 5 from both sides: x = 10 - 5 = 5", "hint": "What do you subtract from both sides to isolate x?"},
                {"text": "Which of these is an algebraic expression?", "options": ["2x + 3", "2 + 3 = 5", "The cat sat", "x and y"], "correct_answer": 0, "explanation": "2x + 3 combines a variable (x) with numbers using operations — that's an algebraic expression.", "hint": "Look for a combination of variables and numbers."}
            ],
            "medium": [
                {"text": "Solve for x: 3x - 7 = 14", "options": ["7", "3", "21", "2.3"], "correct_answer": 0, "explanation": "3x = 14 + 7 = 21, so x = 21/3 = 7", "hint": "First add 7 to both sides, then divide by 3."},
                {"text": "What is the slope-intercept form of a linear equation?", "options": ["y = mx + b", "ax² + bx + c = 0", "y = x²", "ax + by = c"], "correct_answer": 0, "explanation": "y = mx + b is the slope-intercept form, where m is slope and b is y-intercept.", "hint": "It involves slope (m) and y-intercept (b)."}
            ],
            "hard": [
                {"text": "Find all values of x satisfying: x² - 5x + 6 = 0", "options": ["x = 2 and x = 3", "x = -2 and x = -3", "x = 1 and x = 6", "x = 5 and x = 1"], "correct_answer": 0, "explanation": "Factor: (x-2)(x-3) = 0, so x = 2 or x = 3. Verify: 4-10+6=0 ✓ and 9-15+6=0 ✓", "hint": "Try to factor the quadratic into two binomials."},
                {"text": "If f(x) = 2x² - 3x + 1, what is f'(x)?", "options": ["4x - 3", "2x - 3", "4x² - 3", "x² - 3x"], "correct_answer": 0, "explanation": "Using power rule: d/dx(2x²) = 4x, d/dx(-3x) = -3, d/dx(1) = 0. So f'(x) = 4x - 3", "hint": "Apply the power rule: d/dx(axⁿ) = naxⁿ⁻¹"}
            ]
        },
        "Geometry": {
            "easy": [
                {"text": "How many sides does a triangle have?", "options": ["3", "4", "5", "6"], "correct_answer": 0, "explanation": "A triangle always has exactly 3 sides and 3 angles.", "hint": "The word 'tri' means three!"},
                {"text": "What is the perimeter of a square with side length 4?", "options": ["16", "8", "4", "12"], "correct_answer": 0, "explanation": "Perimeter = 4 × side = 4 × 4 = 16", "hint": "A square has 4 equal sides. Add them all up!"}
            ],
            "medium": [
                {"text": "What is the area of a circle with radius 5?", "options": ["78.54", "31.4", "25", "10π"], "correct_answer": 0, "explanation": "Area = πr² = π × 25 ≈ 78.54 square units", "hint": "Use the formula A = πr²"}
            ],
            "hard": [
                {"text": "In triangle ABC, if angle A = 45°, angle B = 60°, and side c = 10, find side a using the Law of Sines.", "options": ["7.32", "10.00", "8.66", "5.77"], "correct_answer": 0, "explanation": "By Law of Sines: a/sin(A) = c/sin(C). C = 180-45-60 = 75°. a = 10×sin(45°)/sin(75°) ≈ 7.32", "hint": "Use Law of Sines: a/sin(A) = c/sin(C). First find angle C."}
            ]
        }
    },
    "Computer Science": {
        "Python Programming": {
            "easy": [
                {"text": "How do you print 'Hello World' in Python?", "options": ["print('Hello World')", "echo 'Hello World'", "console.log('Hello World')", "printf('Hello World')"], "correct_answer": 0, "explanation": "Python uses the print() function to display output.", "hint": "Python has a built-in function for displaying text."},
                {"text": "What symbol is used for comments in Python?", "options": ["#", "//", "/*", "--"], "correct_answer": 0, "explanation": "In Python, the # symbol starts a single-line comment.", "hint": "It's a common keyboard symbol used in many contexts."},
                {"text": "Which of these is a valid Python variable name?", "options": ["my_variable", "2variable", "my-variable", "class"], "correct_answer": 0, "explanation": "Variable names must start with a letter or underscore, contain only letters, numbers, and underscores, and not be a reserved keyword.", "hint": "Variables can't start with numbers or use hyphens."}
            ],
            "medium": [
                {"text": "What is the output of: print(type([1, 2, 3]))?", "options": ["<class 'list'>", "<class 'tuple'>", "<class 'array'>", "<class 'dict'>"], "correct_answer": 0, "explanation": "[1, 2, 3] is a list in Python. The type() function returns the data type.", "hint": "Square brackets [] in Python create a specific data structure."},
                {"text": "What does 'def' keyword do in Python?", "options": ["Defines a function", "Declares a variable", "Creates a class", "Imports a module"], "correct_answer": 0, "explanation": "The 'def' keyword is used to define (create) a function in Python.", "hint": "Think about what 'def' could be short for."}
            ],
            "hard": [
                {"text": "What is the time complexity of Python's list.sort()?", "options": ["O(n log n)", "O(n²)", "O(n)", "O(log n)"], "correct_answer": 0, "explanation": "Python uses Timsort for list.sort(), which has O(n log n) average and worst-case complexity.", "hint": "Python uses a hybrid sorting algorithm. Think about the most efficient comparison-based sort."},
                {"text": "What does this list comprehension produce: [x**2 for x in range(5) if x % 2 == 0]?", "options": ["[0, 4, 16]", "[0, 1, 4, 9, 16]", "[4, 16]", "[0, 4]"], "correct_answer": 0, "explanation": "range(5) gives 0,1,2,3,4. Even numbers (x%2==0): 0,2,4. Their squares: 0,4,16.", "hint": "First filter even numbers from 0-4, then square each."}
            ]
        },
        "Data Structures": {
            "easy": [
                {"text": "What is an array?", "options": ["A collection of elements stored in contiguous memory", "A single variable", "A type of loop", "A database table"], "correct_answer": 0, "explanation": "An array stores multiple elements of the same type in contiguous (adjacent) memory locations.", "hint": "Think of a row of boxes, each holding an item."},
            ],
            "medium": [
                {"text": "What is the time complexity of searching in a balanced Binary Search Tree?", "options": ["O(log n)", "O(n)", "O(1)", "O(n²)"], "correct_answer": 0, "explanation": "In a balanced BST, each comparison eliminates half the remaining nodes, giving O(log n) search time.", "hint": "Each comparison cuts the search space in half."}
            ],
            "hard": [
                {"text": "What is the amortized time complexity of push operation in a dynamic array?", "options": ["O(1)", "O(n)", "O(log n)", "O(n²)"], "correct_answer": 0, "explanation": "Although occasional resizing is O(n), amortized over many operations the average cost per push is O(1) due to doubling strategy.", "hint": "Consider the average cost across many operations, not the worst case."}
            ]
        }
    },
    "Physics": {
        "Mechanics": {
            "easy": [
                {"text": "What is Newton's First Law of Motion?", "options": ["An object at rest stays at rest unless acted upon by a force", "F = ma", "For every action there is an equal and opposite reaction", "Energy cannot be created or destroyed"], "correct_answer": 0, "explanation": "Newton's First Law (Law of Inertia) states that objects maintain their state of motion unless a net force acts on them.", "hint": "Think about what happens to a ball sitting still on the ground."},
                {"text": "What is the SI unit of force?", "options": ["Newton (N)", "Joule (J)", "Watt (W)", "Pascal (Pa)"], "correct_answer": 0, "explanation": "Force is measured in Newtons (N), named after Sir Isaac Newton. 1 N = 1 kg⋅m/s²", "hint": "It's named after a famous scientist who studied gravity."}
            ],
            "medium": [
                {"text": "A car accelerates from 0 to 60 m/s in 10 seconds. What is its acceleration?", "options": ["6 m/s²", "600 m/s²", "0.6 m/s²", "60 m/s²"], "correct_answer": 0, "explanation": "a = Δv/Δt = (60-0)/10 = 6 m/s²", "hint": "Use a = change in velocity / time taken"}
            ],
            "hard": [
                {"text": "A projectile is launched at 45° with initial velocity v₀. What is the maximum range?", "options": ["v₀²/g", "v₀²/(2g)", "2v₀²/g", "v₀/g"], "correct_answer": 0, "explanation": "Range = v₀²sin(2θ)/g. At θ=45°, sin(90°)=1, so Range = v₀²/g (maximum range)", "hint": "Use R = v₀²sin(2θ)/g and find what angle maximizes it."}
            ]
        }
    }
}


async def get_ai_explanation(topic: str, subject: str, level: str, concept: str = "") -> str:
    """Get AI explanation adapted to the student's level."""
    if settings.AI_PROVIDER == "watsonx":
        return await _watsonx_explanation(topic, subject, level, concept)
    elif settings.AI_PROVIDER == "openai":
        return await _openai_explanation(topic, subject, level, concept)
    else:
        return _mock_explanation(topic, subject, level)


def _mock_explanation(topic: str, subject: str, level: str) -> str:
    subject_key = subject if subject in MOCK_EXPLANATIONS.get(level, {}) else "default"
    level_key = level if level in MOCK_EXPLANATIONS else "intermediate"
    explanations = MOCK_EXPLANATIONS.get(level_key, {})
    return explanations.get(subject_key, explanations.get("default", "Let me explain this concept..."))


async def get_ai_questions(topic_id: int, topic_name: str, subject: str, difficulty: str, count: int = 3) -> List[Dict]:
    """Generate quiz questions for a given topic and difficulty."""
    if settings.AI_PROVIDER in ("watsonx", "openai"):
        return await _ai_generate_questions(topic_name, subject, difficulty, count)
    return _mock_questions(topic_name, subject, difficulty, count)


def _mock_questions(topic_name: str, subject: str, difficulty: str, count: int) -> List[Dict]:
    # Try to get subject/topic specific questions
    subject_questions = SUBJECT_TOPIC_QUESTIONS.get(subject, {})
    topic_questions = subject_questions.get(topic_name, {})
    diff_questions = topic_questions.get(difficulty, [])

    if not diff_questions:
        diff_questions = MOCK_QUESTIONS.get(difficulty, MOCK_QUESTIONS["medium"])

    # Sample and ensure we have enough
    questions = diff_questions.copy()
    while len(questions) < count:
        questions.extend(diff_questions)

    selected = random.sample(questions, min(count, len(questions)))
    return [{"id": i + 1, **q} for i, q in enumerate(selected)]


async def get_ai_chat_response(message: str, topic: str, subject: str, level: str, history: List[Dict]) -> Dict:
    """Get AI chatbot response."""
    if settings.AI_PROVIDER == "watsonx":
        return await _watsonx_chat(message, topic, subject, level, history)
    elif settings.AI_PROVIDER == "openai":
        return await _openai_chat(message, topic, subject, level, history)
    else:
        return _mock_chat(message, topic, subject, level)


def _mock_chat(message: str, topic: str, subject: str, level: str) -> Dict:
    msg_lower = message.lower()

    if any(w in msg_lower for w in ["what is", "explain", "define", "tell me"]):
        response = _mock_explanation(topic, subject, level)
        suggestions = ["Can you give me an example?", "How does this apply in real life?", "What should I learn next?"]
    elif any(w in msg_lower for w in ["example", "show me", "demonstrate"]):
        if level == "beginner":
            response = f"Sure! Here's a simple example for **{topic}**:\n\nImagine you're at a shop with 10 coins. If something costs 6 coins, you'd need to figure out how to solve it step by step. That's exactly what this concept helps you do!\n\n**Step 1**: Understand what you have\n**Step 2**: Identify what you need\n**Step 3**: Apply the rule\n\nDoes this help? Try it with a different number!"
        elif level == "advanced":
            response = f"Let's look at an advanced application of **{topic}**:\n\nConsider a real-world engineering problem where you need to optimize multiple variables simultaneously. The classical approach breaks down when dealing with non-linear constraints...\n\n**Advanced Example:**\nGiven constraints C1, C2 and objective function F, we apply Lagrange multipliers to find the saddle point. This gives us the globally optimal solution under the given constraints.\n\nWant to explore a specific edge case?"
        else:
            response = f"Here's a practical example of **{topic}**:\n\nIn a typical scenario, you'd start by identifying the key variables. For instance, if we have values A=5 and B=3, we can apply the concept to get: Result = A operation B = 8.\n\n**Key Insight:** Always verify your answer makes sense in context."
        suggestions = ["Can you explain that differently?", "What about more complex examples?", "How do I practice this?"]
    elif any(w in msg_lower for w in ["help", "confused", "don't understand", "stuck"]):
        if level == "beginner":
            response = f"No worries at all! Learning **{topic}** can feel tricky at first, but we'll figure it out together.\n\nLet's start from the very beginning:\n\n**The Simplest Version:**\nForget everything complicated for now. At its heart, this concept is just about [the core idea].\n\n**A Super Simple Way to Think About It:**\nImagine you're organizing your toys. You sort them by size, color, or type. That's basically what we're doing with numbers/concepts here!\n\nTake your time — there's no rush. What specific part is confusing you?"
        else:
            response = f"Let's work through the confusion together!\n\nWhen students get stuck on **{topic}**, it's usually because of one of these common misconceptions:\n\n1. **Misconception 1**: Thinking the concept is more complicated than it is\n2. **Misconception 2**: Trying to memorize without understanding\n3. **Misconception 3**: Missing a prerequisite concept\n\nWhich of these resonates with you? Let's tackle it head-on."
        suggestions = ["Can you explain step by step?", "What are common mistakes?", "Can I try a practice problem?"]
    elif any(w in msg_lower for w in ["quiz", "test", "practice", "question"]):
        response = f"I love your enthusiasm for practice! Testing yourself is one of the best ways to learn **{topic}**.\n\n**Before we practice, let me give you a tip:**\nFor your level ({level}), focus on {'understanding the basic patterns first' if level == 'beginner' else 'applying the concepts in varied scenarios' if level == 'intermediate' else 'analyzing edge cases and optimizing solutions'}.\n\n**Quick Self-Check:**\nCan you explain the main concept in your own words? If yes, you're ready to practice!"
        suggestions = ["Start a practice quiz", "What level should I try?", "Show me a sample question"]
    else:
        response = f"Great question about **{topic}**!\n\nHere's how I think about this:\n\n{'Since you are building your foundation, the most important thing to understand is the core principle before moving to applications.' if level == 'beginner' else 'At your level, you should be able to connect this concept to what you already know and apply it to new situations.' if level == 'intermediate' else 'This is a nuanced question that requires understanding the theoretical underpinnings. Let me give you a rigorous analysis.'}\n\n**Key Insight:**\n{topic} is fundamentally about understanding patterns and applying systematic thinking. The more you practice, the more intuitive it becomes.\n\nWhat aspect would you like to explore further?"
        suggestions = [
            f"Explain {topic} for a {level} learner",
            "Give me a practice question",
            "What should I learn next?"
        ]

    return {"response": response, "suggested_questions": suggestions}


async def _openai_explanation(topic: str, subject: str, level: str, concept: str) -> str:
    try:
        from openai import AsyncOpenAI
        client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        level_desc = {
            "beginner": "simple language, everyday examples, step-by-step breakdowns, analogies",
            "intermediate": "moderate complexity, connecting basics to applications, worked examples",
            "advanced": "rigorous analysis, deep concepts, real-world complexity, critical thinking"
        }.get(level, "moderate complexity")
        prompt = f"You are an expert tutor. Explain '{topic}' in {subject} for a {level} student. Use {level_desc}. Be engaging and educational. Format with markdown."
        response = await client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=600
        )
        return response.choices[0].message.content
    except Exception:
        return _mock_explanation(topic, subject, level)


async def _openai_chat(message: str, topic: str, subject: str, level: str, history: List[Dict]) -> Dict:
    try:
        from openai import AsyncOpenAI
        client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        system_prompt = f"""You are an expert AI tutor teaching '{topic}' in {subject}.
The student's level is: {level}.
Adapt your explanation complexity accordingly:
- beginner: simple, analogies, step-by-step
- intermediate: moderate, applications, examples  
- advanced: rigorous, deep analysis, challenges
Never just give answers — guide the student to discover them. Format responses with markdown."""
        messages = [{"role": "system", "content": system_prompt}]
        for h in history[-6:]:
            messages.append({"role": h["role"], "content": h["content"]})
        messages.append({"role": "user", "content": message})
        response = await client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=messages,
            max_tokens=500
        )
        reply = response.choices[0].message.content
        return {"response": reply, "suggested_questions": ["Tell me more", "Give me an example", "Quiz me on this"]}
    except Exception:
        return _mock_chat(message, topic, subject, level)


async def _watsonx_explanation(topic: str, subject: str, level: str, concept: str) -> str:
    try:
        from ibm_watsonx_ai import APIClient, Credentials
        from ibm_watsonx_ai.foundation_models import ModelInference
        credentials = Credentials(url=settings.WATSONX_URL, api_key=settings.WATSONX_API_KEY)
        client = APIClient(credentials)
        model = ModelInference(model_id="ibm/granite-13b-instruct-v2", api_client=client, project_id=settings.WATSONX_PROJECT_ID)
        level_desc = {"beginner": "simple language with examples", "intermediate": "moderate complexity", "advanced": "rigorous and deep"}.get(level, "moderate")
        prompt = f"Explain '{topic}' in {subject} for a {level} student using {level_desc}. Be clear and educational.\n\nExplanation:"
        result = model.generate_text(prompt=prompt, params={"max_new_tokens": 500})
        return result
    except Exception:
        return _mock_explanation(topic, subject, level)


async def _watsonx_chat(message: str, topic: str, subject: str, level: str, history: List[Dict]) -> Dict:
    try:
        from ibm_watsonx_ai import APIClient, Credentials
        from ibm_watsonx_ai.foundation_models import ModelInference
        credentials = Credentials(url=settings.WATSONX_URL, api_key=settings.WATSONX_API_KEY)
        client = APIClient(credentials)
        model = ModelInference(model_id="ibm/granite-13b-instruct-v2", api_client=client, project_id=settings.WATSONX_PROJECT_ID)
        history_text = "\n".join([f"{h['role'].title()}: {h['content']}" for h in history[-4:]])
        prompt = f"You are a tutor for {subject} teaching '{topic}' to a {level} student.\n{history_text}\nStudent: {message}\nTutor:"
        result = model.generate_text(prompt=prompt, params={"max_new_tokens": 400})
        return {"response": result, "suggested_questions": ["Tell me more", "Give me an example", "Quiz me"]}
    except Exception:
        return _mock_chat(message, topic, subject, level)


async def _ai_generate_questions(topic_name: str, subject: str, difficulty: str, count: int) -> List[Dict]:
    return _mock_questions(topic_name, subject, difficulty, count)
