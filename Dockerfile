FROM node:22-bookworm-slim

# Native build tools fallback for better-sqlite3 on Linux
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy manifests first for better Docker layer caching
COPY package.json ./
COPY server/package.json server/package-lock.json* ./server/
COPY client/package.json client/package-lock.json* ./client/

# Install dependencies
RUN npm install --prefix server
RUN npm install --prefix client

# Copy source code
COPY server ./server
COPY client ./client

# Build frontend (client/dist) and backend (server/dist + schema.sql)
RUN npm run build --prefix client
RUN npm run build --prefix server

# Ensure persistent data directory exists
RUN mkdir -p /app/data

ENV NODE_ENV=production
ENV DOCKER_CONTAINER=1
ENV PORT=5000
ENV DB_PATH=/app/data/ruya_mobile.db

EXPOSE 5000

CMD ["node", "server/dist/index.js"]
