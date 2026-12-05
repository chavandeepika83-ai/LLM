@echo off
echo ======================================
echo AI Tutor for Every Learner - Windows Setup
echo ======================================
echo.

echo Setting up Backend...
cd backend

if not exist "venv" (
    python -m venv venv
    echo Virtual environment created
)

call venv\Scripts\activate

pip install -r requirements.txt -q
echo Python dependencies installed

if not exist ".env" (
    copy .env.example .env
    echo .env created from .env.example
    echo NOTE: Edit backend\.env to set your database and AI credentials
)

echo.
echo Starting Backend on http://localhost:8000 ...
start "AI Tutor Backend" cmd /k "venv\Scripts\activate && uvicorn main:app --reload --host 0.0.0.0 --port 8000"

timeout /t 4 /nobreak > nul

echo.
echo Setting up Frontend...
cd ..\frontend

if not exist "node_modules" (
    echo Installing Node.js dependencies...
    npm install
)

echo.
echo Starting Frontend on http://localhost:3000 ...
start "AI Tutor Frontend" cmd /k "npm start"

echo.
echo ======================================
echo Application is starting!
echo.
echo Frontend: http://localhost:3000
echo Backend:  http://localhost:8000
echo API Docs: http://localhost:8000/docs
echo.
echo Demo accounts:
echo   Advanced: alex@demo.com / demo123
echo   Beginner: sam@demo.com / demo123
echo ======================================
pause
