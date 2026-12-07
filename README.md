# PrepAI

PrepAI is an AI-powered technical interview practice app. Choose a technology and difficulty, answer generated questions, and review feedback and scores for each response.

## Features

- Account registration and sign-in with JWT authentication.
- AI-generated technical interview questions with beginner, intermediate, and advanced difficulty.
- Optional timed practice: five minutes per question. A timed-out question receives `0/10` and the session advances automatically.
- AI feedback and a score from `1` to `10` for each submitted answer.
- Session reports with per-question feedback and an overall score out of `question count × 10`.
- Up to 20 completed session summaries saved in the browser's local storage.
- Redis-backed question caching.
- Docker Compose setup for the API, frontend, MongoDB, and Redis.

## Requirements

- Docker Engine and Docker Compose plugin.
- An OpenRouter API key for AI-generated questions and answer evaluations.

## Run with Docker

1. Create `Backend/.env` with the following values:

   ```env
   OPENROUTER_API_KEY=your_openrouter_api_key
   JWT_SECRET=replace_with_a_long_random_secret
   ```

   Keep this file private. It is excluded from Git.

2. From the project root, start the full stack:

   ```bash
   cd Backend
   docker compose -p prepai up --build -d
   ```

3. Open the app and API:

   - Frontend: <http://localhost:8080>
   - API: <http://localhost:5000>

To view service logs:

```bash
cd Backend
docker compose -p prepai logs -f api frontend
```

To stop the services without deleting MongoDB data:

```bash
cd Backend
docker compose -p prepai down
```

Do not use `docker compose down -v` unless you intend to delete the database volume.

## Run the Frontend Locally

Keep the API, MongoDB, and Redis running, then start Vite in a separate terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open <http://localhost:5173>. The default API URL is `http://localhost:5000/api`. To override it, create `frontend/.env` based on `frontend/.env.example` and set `VITE_API_URL`.

To run the frontend in Docker with the rest of the app, use the Docker Compose instructions above. Compose builds the frontend for production and serves it with Nginx on port `8080`.

## Configuration

| Variable | Used by | Description |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | Backend | API key used to generate questions and evaluate answers. |
| `JWT_SECRET` | Backend | Secret used to sign authentication tokens. |
| `PORT` | Backend | API port; defaults to `5000`. |
| `MONGOURI` | Backend | MongoDB connection string; defaults to `mongodb://127.0.0.1:27017/prepai` outside Docker. |
| `REDIS_URI` | Backend | Redis connection string; defaults to `redis://127.0.0.1:6379` outside Docker. |
| `VITE_API_URL` | Frontend | API base URL; defaults to `http://localhost:5000/api`. |

Inside Docker Compose, the API connects to MongoDB at `mongodb:27017` and Redis at `redis:6379`. The browser-facing frontend API URL should point to a host and port accessible from the browser.

## API Reference

Interview endpoints require an `Authorization: Bearer <token>` header.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register with `name`, `email`, and `password`. |
| `POST` | `/api/auth/login` | Sign in with `email` and `password`. |
| `POST` | `/api/interview/start` | Start a session with `techStack`, optional `difficulty` (`beginner`, `intermediate`, or `advance`), and optional `questionCount`. |
| `POST` | `/api/interview/submit` | Submit an answer with `interviewId` and `answer`; timed mode submits `{ "interviewId": "...", "timedOut": true }` on timeout. |
| `GET` | `/api/interview/report/:id` | Fetch the authenticated user's session report. |

The AI evaluator scores each answer from `1` to `10`. Overall session score is the sum of question scores, shown out of `10 × total questions`.

## Project Structure

```text
Backend/    Express API, MongoDB models, Redis, and Docker Compose
frontend/   React + Vite app, Axios API client, Nginx, and frontend Dockerfile
```