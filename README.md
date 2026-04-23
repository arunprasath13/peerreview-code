# Code Review App

Minimal code review platform with a React frontend, Express backend, MongoDB, diff view, reviewer comments, and Monaco editor support.

## Tech Stack

- Frontend: React, TypeScript, Vite, Monaco Editor
- Backend: Node.js, Express, TypeScript, Mongoose
- Database: MongoDB
- DevOps: Docker, Docker Compose, GitHub Actions

## Features

- User login and registration
- Protected dashboard and editor routes
- Code editor with JavaScript, TypeScript, Python, JSON, and Bash support
- Live output preview
- Submission review flow
- Diff view for code comparison
- Reviewer comments by line number
- Edit and resubmit after review feedback
- Search and status filters on the dashboard

## Project Structure

- `frontend/` - React app
- `backend/` - Express API
- `docker-compose.yml` - local full-stack setup
- `.github/workflows/ci.yml` - CI pipeline

## Local Setup

### Backend

Create `backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/code-review
JWT_SECRET=replace_with_a_strong_secret
```

Install and run:

```bash
cd backend
npm install
npm run dev
```

### Frontend

Create `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000
```

Install and run:

```bash
cd frontend
npm install
npm run dev
```

## Docker

Run the full stack with Docker Compose:

```bash
docker compose up --build
```

Services:

- Frontend: `http://localhost:8080`
- Backend: `http://localhost:5000`
- Health check: `http://localhost:5000/health`

## Environment Variables

Backend:

- `PORT`
- `MONGO_URI`
- `JWT_SECRET`

Frontend:

- `VITE_API_BASE_URL`

## CI

GitHub Actions runs:

- backend build
- frontend build
- frontend lint

## Pre-commit Checks

Enable the versioned git hook directory once:

```bash
git config core.hooksPath .githooks
```

The pre-commit hook runs:

- frontend lint
- frontend build
- backend build

## Notes

- Do not commit real secrets in `.env` files.
- Use the `.env.example` files as templates.
