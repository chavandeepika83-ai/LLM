from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine
from app import models
from app.routes import auth, topics, assessment, quiz, chat, dashboard, compare
from app.routes import explain, smart_quiz, learning_proof, progression, learning_cycle
from app.database import SessionLocal
from app.seed import seed_database

models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AI Tutor Platform API",
    description="Adaptive personalized learning platform powered by AI",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers — original
app.include_router(auth.router)
app.include_router(topics.router)
app.include_router(assessment.router)
app.include_router(quiz.router)
app.include_router(chat.router)
app.include_router(dashboard.router)
app.include_router(compare.router)
# Register routers — 5 new features
app.include_router(explain.router)
app.include_router(smart_quiz.router)
app.include_router(learning_proof.router)
app.include_router(progression.router)
app.include_router(learning_cycle.router)


@app.on_event("startup")
def startup_event():
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()


@app.get("/")
def root():
    return {"message": "AI Tutor Platform API", "version": "1.0.0", "status": "running"}


@app.get("/health")
def health():
    return {"status": "healthy"}
