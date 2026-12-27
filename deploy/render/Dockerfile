# One image for Render: the backend also serves the website, so the whole app
# runs as a single service. Build it from the project's top folder:
#   docker build -f deploy/render/Dockerfile -t planora-render .
# (docker-compose.yml uses backend/Dockerfile and frontend/Dockerfile instead.)

# Build the website
FROM node:24-alpine AS frontend
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Build the backend
FROM node:24-alpine AS backend
RUN apk add --no-cache openssl
WORKDIR /app
COPY backend/package*.json ./
COPY backend/prisma ./prisma/
RUN npm ci
COPY backend/ ./
RUN npx prisma generate && npm run build

# Final image: only what is needed to run
FROM node:24-alpine
RUN apk add --no-cache openssl
WORKDIR /app
COPY backend/package*.json ./
COPY backend/prisma ./prisma/
RUN npm ci --omit=dev && npx prisma generate && npm cache clean --force

# src/routes is also read at runtime for the API docs
COPY --from=backend /app/dist ./dist
COPY --from=backend /app/src ./src
COPY --from=frontend /app/dist ./public
COPY deploy/render/start.sh ./start.sh

RUN mkdir -p /app/uploads && chown node:node /app/uploads

ENV NODE_ENV=production
ENV FRONTEND_DIR=/app/public
USER node

CMD ["sh", "start.sh"]
