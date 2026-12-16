# Next.js website + admin (standalone output)
FROM node:20-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN npm ci

FROM node:20-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Public API URL is baked into the browser bundle at build time.
ARG NEXT_PUBLIC_API_URL=""
ARG NEXT_PUBLIC_GTM_ID=""
# Booking link for every "Book a Demo" button; empty = the Contact Us section.
ARG NEXT_PUBLIC_BOOK_DEMO_URL="https://app.axpense.net/register"
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_GTM_ID=$NEXT_PUBLIC_GTM_ID \
    NEXT_PUBLIC_BOOK_DEMO_URL=$NEXT_PUBLIC_BOOK_DEMO_URL \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S nodejs && adduser -S nextjs -G nodejs && mkdir -p /var/lib/axpense-fx && chown nextjs:nodejs /var/lib/axpense-fx
COPY --from=build /app/public ./public
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
