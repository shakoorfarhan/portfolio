# ---- Dependencies ----
FROM node:20-alpine AS deps
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate --schema=./prisma/schema.prisma

# ---- Build ----
FROM node:20-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_DISABLE_ESLINT=true

# Ensure Prisma client is generated
RUN npx prisma generate --schema=./prisma/schema.prisma

# Build Next.js app
RUN npm run build

# ---- Runtime ----
FROM node:20-alpine AS runner
WORKDIR /app
RUN apk add --no-cache dumb-init curl
RUN curl -fsSL https://github.com/aptible/supercronic/releases/download/v0.2.29/supercronic-linux-amd64 -o /usr/local/bin/supercronic \
    && chmod +x /usr/local/bin/supercronic

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=builder /app/.next ./.next
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public
COPY --from=deps /app/node_modules ./node_modules
COPY prisma ./prisma
COPY package*.json ./
COPY docker/entrypoint.sh /entrypoint.sh
COPY docker/cron/warm-jobs.cron /etc/cron.d/warm-jobs
RUN chmod +x /entrypoint.sh
RUN chmod 0644 /etc/cron.d/warm-jobs

EXPOSE 3000
ENTRYPOINT ["dumb-init", "--"]
CMD ["/entrypoint.sh"]
