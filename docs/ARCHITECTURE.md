# AI Venture Studio Architecture

## System Overview

AI Venture Studio is split into a Next.js web app, a NestJS API, and a PostgreSQL database. The API owns user profiles, generated opportunities, reports, and AI orchestration. The web app owns authentication UX, onboarding, dashboard workflows, and report display.

## Request Flow

1. User signs in with email or Google through NextAuth.
2. The web app sends the authenticated email and JWT bearer token to the API.
3. User completes onboarding through `POST /profile`.
4. `POST /opportunities/generate` uses the profile to create five LLM-backed opportunities.
5. The user selects an opportunity.
6. `POST /reports/generate` runs the orchestrator:
   - opportunity generator context
   - CEO agent
   - CTO agent
   - Marketing agent
   - Finance agent
   - Roadmap agent
7. The API validates every agent response with Zod and persists the final report.

## Agent Architecture

Each agent is deterministic, schema-bound, and isolated behind a service class. The orchestrator is the only service that coordinates multiple agents. This keeps prompt changes local and makes future agent retries, caching, streaming, and evaluation straightforward.

## API Surface

- `POST /auth/login`
- `POST /profile`
- `GET /profile/me`
- `POST /opportunities/generate`
- `GET /opportunities`
- `GET /opportunities/:id`
- `POST /reports/generate`
- `GET /reports/:id`

## Production Notes

- Use Neon for Postgres.
- Use Railway for the NestJS API.
- Use Vercel for the Next.js app.
- Set `GEMINI_MODEL` to choose the Gemini model used by the agent orchestrator.
- Add request rate limiting before public launch.
- Add background jobs for long report generations when reports become more complex.
