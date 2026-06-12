# Setup Instructions

## Prerequisites

- Node.js 20+
- Corepack enabled
- PostgreSQL database, local or Neon
- Gemini API key

## Install

```bash
corepack enable
corepack pnpm install
cp .env.example .env
```

Fill in:

- `DATABASE_URL`
- `GEMINI_API_KEY`
- `JWT_SECRET`
- `NEXTAUTH_SECRET`
- Google OAuth credentials, if Google login is enabled

## Database

```bash
corepack pnpm prisma:generate
corepack pnpm db:migrate
```

## Development

```bash
corepack pnpm dev
```

- Web: `http://localhost:3000`
- API: `http://localhost:4000`

## Verification

```bash
corepack pnpm typecheck
corepack pnpm build
```
