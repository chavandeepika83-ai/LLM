#!/bin/bash
# Quick start script for AI Tutor Platform

echo "🚀 AI Tutor for Every Learner - Setup"
echo "======================================"

# Backend setup
echo ""
echo "📦 Setting up Backend..."
cd backend

if [ ! -d "venv" ]; then
  python3 -m venv venv
  echo "✅ Virtual environment created"
fi

source venv/bin/activate 2>/dev/null || . venv/Scripts/activate 2>/dev/null

pip install -r requirements.txt -q
echo "✅ Python dependencies installed"

if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "✅ .env file created from .env.example"
  echo "⚠️  Edit backend/.env to set your database and AI credentials"
fi

echo ""
echo "🗄️  Starting Backend (http://localhost:8000)..."
uvicorn main:app --reload --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!
echo "Backend PID: $BACKEND_PID"

# Wait for backend to start
sleep 3

# Frontend setup
echo ""
echo "⚛️  Setting up Frontend..."
cd ../frontend

if [ ! -d "node_modules" ]; then
  npm install
  echo "✅ Node.js dependencies installed"
fi

echo ""
echo "🌐 Starting Frontend (http://localhost:3000)..."
npm start &
FRONTEND_PID=$!

echo ""
echo "======================================"
echo "✅ Application started!"
echo ""
echo "Frontend: http://localhost:3000"
echo "Backend:  http://localhost:8000"
echo "API Docs: http://localhost:8000/docs"
echo ""
echo "Demo accounts:"
echo "  Advanced: alex@demo.com / demo123"
echo "  Beginner: sam@demo.com / demo123"
echo "======================================"

wait $BACKEND_PID $FRONTEND_PID
