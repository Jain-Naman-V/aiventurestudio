FROM node:22-slim AS builder
WORKDIR /app
RUN npm i -g pnpm@9.15.4
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/ apps/api/
COPY packages/shared/ packages/shared/
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @aivs/shared build
RUN pnpm --filter @aivs/api prisma:generate
RUN pnpm --filter @aivs/api build

FROM node:22-slim
WORKDIR /app
RUN npm i -g pnpm@9.15.4
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder /app/apps/api/package.json ./apps/api/package.json
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=builder /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
RUN pnpm install --prod --frozen-lockfile
EXPOSE 4000
CMD ["node", "apps/api/dist/main.js"]
