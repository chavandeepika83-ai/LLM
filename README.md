# AI Tutor for Every Learner

AI Tutor for Every Learner is an adaptive, AI-powered personalized learning platform that provides a different learning experience for each student. It identifies a learner's current understanding and adjusts explanations, quiz difficulty, practice questions, learning recommendations, and progression based on individual performance.

The platform includes adaptive assessments, alternative explanations, smart quizzes, learning proof, dynamic level progression, two-student comparison, and an interactive AI tutor chatbot.

## Table of Contents

- [Problem Statement](#problem-statement)
- [Proposed Solution](#proposed-solution)
- [Key Features](#key-features)
- [Technologies Used](#technologies-used)
- [AI Tools, Models, and Libraries](#ai-tools-models-and-libraries)
- [System Requirements](#system-requirements)
- [Installation](#installation)
- [Running the Project](#running-the-project)
- [Demo Accounts](#demo-accounts)
- [API Documentation](#api-documentation)
- [Environment Variables](#environment-variables)
- [Project Structure](#project-structure)

## Problem Statement

Traditional learning platforms typically present the same explanations, learning materials, and question difficulty to every student. This approach does not account for differences in prior knowledge, learning speed, and understanding.

Some students need simple explanations and more practice, while others are ready for advanced content and challenging questions. Students can also appear to make progress without proving that they understand or retain a concept.

There is a need for a personalized learning system that:

- Evaluates a student's initial knowledge.
- Adapts explanations and difficulty to the student's level.
- Explains difficult concepts in different ways.
- Tracks actual learning improvement.
- Provides topic-wise progress and learning recommendations.

## Proposed Solution

AI Tutor for Every Learner provides an individual learning journey for every student. After an initial assessment, the platform assigns a learning profile and adapts the lesson experience accordingly.

The system supports three levels:

1. **Beginner:** Simple language, examples, analogies, and step-by-step explanations.
2. **Intermediate:** Moderate-depth explanations, applications, and worked examples.
3. **Advanced:** Deep analysis, complex examples, and critical-thinking challenges.

The platform evaluates quiz performance and progress to adjust difficulty and identify learning gaps. Before-and-after testing is used to measure whether a student has improved after studying a topic.

## Key Features

- **Adaptive Intelligence:** Adjusts content difficulty according to student performance.
- **Initial Assessment:** Measures the student's starting knowledge level.
- **Explain Again Differently:** Provides a concept in simpler, example-based, analogy-based, or step-by-step formats.
- **Smart Question Generator:** Generates practice questions at easy, medium, or hard difficulty levels.
- **Learning Proof:** Compares pre-test and post-test results to verify improvement.
- **Dynamic Level Progression:** Moves students between beginner, intermediate, and advanced levels.
- **Two-Student Comparison:** Demonstrates how two learners can receive different explanations and questions for the same topic.
- **AI Personal Tutor:** Answers questions and provides follow-up guidance in an interactive chat.
- **Progress Dashboard:** Displays topic mastery, scores, levels, and learning recommendations.
- **Authentication:** Secures accounts with user registration and JWT-based login.

## Technologies Used

| Area | Technology |
|---|---|
| Frontend | React 18 |
| Frontend Routing | React Router DOM 6 |
| Frontend HTTP Client | Axios |
| Styling | Tailwind CSS |
| UI and Icons | Lucide React |
| Notifications | React Hot Toast |
| Animation | Framer Motion |
| Charts | Recharts |
| Markdown Rendering | React Markdown |
| Frontend Build Tool | Create React App / React Scripts 5 |
| Backend Language | Python 3.11+ |
| Backend Framework | FastAPI |
| Server | Uvicorn |
| Database | SQLite by default; PostgreSQL or Neon supported |
| ORM | SQLAlchemy |
| Migrations | Alembic |
| Request Validation | Pydantic |
| Authentication | JWT, Python-Jose, Passlib, and Bcrypt |
| API Communication | REST API |
| Environment Configuration | python-dotenv and Pydantic Settings |
| Version Control | Git and GitHub |

## AI Tools, Models, and Libraries

### AI Providers

- **Mock AI provider:** Used by default and for local development. It provides built-in explanations, questions, and tutor responses without external API credentials.
- **OpenAI:** Optional cloud AI provider for generated explanations and tutor chat.
- **IBM watsonx.ai:** Optional cloud AI provider for explanations and tutor chat.

### AI Models

- **OpenAI GPT-3.5 Turbo** (`gpt-3.5-turbo`) for explanations and interactive tutoring.
- **IBM Granite 13B Instruct v2** (`ibm/granite-13b-instruct-v2`) for watsonx.ai-generated explanations and tutoring.

The provider is selected using `AI_PROVIDER` in the backend `.env` file. External-provider calls fall back to the local mock implementation if an API call or provider configuration fails.

### AI Libraries

- **OpenAI Python SDK:** `openai`
- **IBM watsonx.ai SDK:** `ibm-watsonx-ai`
- **HTTPX:** HTTP communication and asynchronous API operations
- **python-dotenv:** Environment and API-key configuration
- **Pydantic Settings:** Environment-variable validation

### AI Techniques

- Adaptive prompt engineering
- Beginner, intermediate, and advanced prompt instructions
- Conversational chat history
- Difficulty-based question selection
- Pre-test and post-test learning comparison
- Mock fallback responses for offline development

## System Requirements

### Software

- Python 3.11 or newer
- Node.js and npm
- Git
- Visual Studio Code or another code editor
- A modern browser such as Chrome, Edge, Firefox, or Safari
- SQLite for the default local setup
- PostgreSQL or Neon Database for production, if selected

### Hardware

- Dual-core processor or better
- 4 GB RAM minimum
- 8 GB RAM recommended
- Sufficient disk space for Python and Node.js dependencies
- Internet access for package installation and optional cloud AI/database services

## Installation

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd llm1
```

Replace `<YOUR_GITHUB_REPOSITORY_URL>` with your actual repository URL.

### 2. Configure the Backend

```bash
cd backend
python -m venv venv
```

Activate the environment on Windows:

```powershell
venv\Scripts\activate
```

Activate the environment on macOS or Linux:

```bash
source venv/bin/activate
```

Install Python dependencies:

```bash
pip install -r requirements.txt
```

Create the environment file from the example:

**Windows:**

```powershell
copy .env.example .env
```

**macOS/Linux:**

```bash
cp .env.example .env
```

The default configuration uses SQLite and mock AI, so an API key or PostgreSQL database is not required for local development.

### 3. Configure the Frontend

Open a new terminal and return to the project root:

```bash
cd frontend
npm install
```

The frontend uses `http://localhost:8000` as the backend API address by default. To use another backend address, create `frontend/.env` and set:

```env
REACT_APP_API_URL=http://localhost:8000
```

## Running the Project

### Windows Quick Start

From the project root:

```bat
start.bat
```

This script creates the Python environment, installs dependencies, creates `.env` from `.env.example`, and starts both servers.

### macOS/Linux Quick Start

From the project root:

```bash
chmod +x start.sh
./start.sh
```

### Start the Backend Manually

```bash
cd backend
```

Activate the virtual environment, then run:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The backend runs at `http://localhost:8000`.

### Start the Frontend Manually

Open another terminal:

```bash
cd frontend
npm start
```

The frontend runs at `http://localhost:3000`.

### Build the Frontend for Production

```bash
cd frontend
npm run build
```

### Run Frontend Tests

```bash
cd frontend
npm test
```

## Demo Accounts

The seed process creates demo accounts:

| Account | Email | Password |
|---|---|---|
| Advanced learner | `alex@demo.com` | `demo123` |
| Beginner learner | `sam@demo.com` | `demo123` |

You can also register a new account through the application.

# To run the project at once
.\start.bat

## API Documentation

When the backend is running, open:

- API documentation: `http://localhost:8000/docs`
- Alternative documentation: `http://localhost:8000/redoc`
- Backend health check: `http://localhost:8000/health`

## Environment Variables

Configure `backend/.env` using `backend/.env.example` as a reference.

```env
DATABASE_URL=sqlite:///./ai_tutor.db
SECRET_KEY=change-this-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440

AI_PROVIDER=mock

OPENAI_API_KEY=
WATSONX_API_KEY=
WATSONX_PROJECT_ID=
WATSONX_URL=https://us-south.ml.cloud.ibm.com
```

Supported AI provider values are:

- `mock`
- `openai`
- `watsonx`

To use PostgreSQL, set `DATABASE_URL` to a valid PostgreSQL connection string, for example:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/ai_tutor_db
```

## Project Structure

```text
llm1/
|-- backend/
|   |-- app/
|   |   |-- routes/
|   |   |-- ai_service.py
|   |   |-- auth.py
|   |   |-- config.py
|   |   |-- database.py
|   |   |-- models.py
|   |   |-- schemas.py
|   |   `-- seed.py
|   |-- main.py
|   |-- requirements.txt
|   `-- ai_tutor.db
|-- frontend/
|   |-- public/
|   `-- src/
|       |-- api/
|       |-- components/
|       |-- contexts/
|       `-- pages/
|-- start.bat
|-- start.sh
`-- README.md
```