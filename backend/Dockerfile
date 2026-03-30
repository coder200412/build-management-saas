FROM node:20-alpine AS deps

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production

RUN apk add --no-cache dumb-init

COPY --from=deps /app/node_modules ./node_modules
COPY package*.json ./
COPY prisma ./prisma
COPY scripts ./scripts
COPY src ./src

RUN mkdir -p logs && chown -R node:node /app

USER node

EXPOSE 5000

CMD ["dumb-init", "node", "src/server.js"]
