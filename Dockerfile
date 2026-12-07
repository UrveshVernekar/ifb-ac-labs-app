# syntax=docker/dockerfile:1

# ==========================================
# Stage 1: Base Alpine Image
# ==========================================
FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat tzdata
ENV TZ=Asia/Kolkata

# ==========================================
# Stage 2: Install Dependencies
# ==========================================
FROM base AS deps
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# ==========================================
# Stage 3: Build Next.js Application
# ==========================================
FROM base AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Disable telemetry and set production environment
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# Compile Next.js application into standalone bundle
RUN npm run build

# ==========================================
# Stage 4: Production Runner (Minimal Container)
# ==========================================
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV TZ=Asia/Kolkata

# Non-root system user for security
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy public static assets
COPY --from=builder /app/public ./public

# Copy init SQL schema for automated database provisioning
COPY --from=builder --chown=nextjs:nodejs /app/docker/initdb ./docker/initdb

# Copy standalone build bundle & static assets
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

# Start standalone server
CMD ["node", "server.js"]
