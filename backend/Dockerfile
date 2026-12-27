# Build stage
FROM node:24-alpine AS builder

# Install OpenSSL for Prisma
RUN apk add --no-cache openssl

WORKDIR /app

# Install the exact versions from package-lock.json
COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci

# Copy source code
COPY . .

# Generate the Prisma client and build the app and the seed script
RUN npx prisma generate && npm run build

# Production stage
FROM node:24-alpine

# Install OpenSSL for Prisma
RUN apk add --no-cache openssl

WORKDIR /app

# Install production dependencies only, generate the Prisma client
# and remove the npm download cache to keep the image small
COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci --omit=dev && npx prisma generate && npm cache clean --force

# Build output; src/routes is also read at runtime for the API docs
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src ./src

# Writable directory for locally stored attachments (used when S3 is not configured)
RUN mkdir -p /app/uploads && chown node:node /app/uploads

# Use unprivileged node user
USER node

EXPOSE 5000

# Apply any new database migrations, then start the server.
# exec lets the server receive the stop signal from Docker directly.
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node dist/server.js"]
