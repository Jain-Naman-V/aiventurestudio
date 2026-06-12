# AI Venture Studio

AI Venture Studio is an AI-powered founder operating system MVP. Users enter their skills, budget, available time, and goal; the system generates startup opportunities, runs them through specialized AI agents, and produces a structured startup report with a four-week roadmap.

## Apps

- `apps/api`: NestJS API, Prisma, PostgreSQL, Gemini orchestration
- `apps/web`: Next.js 15, NextAuth, TailwindCSS, React Query, Zustand
- `packages/shared`: Shared Zod schemas and TypeScript contracts

## Quick Start

```bash
pnpm install
cp .env.example .env
pnpm prisma:generate
pnpm db:migrate
pnpm dev
```

## Deployment

- Frontend: Vercel
- Backend: Railway
- Database: Neon PostgreSQL
