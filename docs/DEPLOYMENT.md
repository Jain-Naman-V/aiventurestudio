# Deployment Guide

## Database: Neon PostgreSQL

1. Create a Neon project.
2. Copy the pooled PostgreSQL connection string.
3. Set it as `DATABASE_URL` in Railway.
4. Run Prisma migrations from CI or locally against the Neon database.

## Backend: Railway

1. Create a Railway service from this repository.
2. Set root directory to `apps/api`.
3. Build command: `corepack pnpm install --frozen-lockfile && corepack pnpm --filter @aivs/api build`
4. Start command: `corepack pnpm --filter @aivs/api start`
5. Add environment variables:
   - `DATABASE_URL`
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL`
   - `JWT_SECRET`
   - `CORS_ORIGIN`
   - `API_PORT`

## Frontend: Vercel

1. Create a Vercel project from this repository.
2. Set root directory to `apps/web`.
3. Build command: `corepack pnpm --filter @aivs/web build`
4. Output directory: `.next`
5. Add environment variables:
   - `NEXT_PUBLIC_API_URL`
   - `NEXTAUTH_URL`
   - `NEXTAUTH_SECRET`
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`

## Release Checklist

- `corepack pnpm typecheck`
- `corepack pnpm build`
- `corepack pnpm db:migrate`
- Verify email login
- Verify Google login
- Generate five opportunities
- Generate and save a report
