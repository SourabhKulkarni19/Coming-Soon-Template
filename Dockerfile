# ── Stage: production ──────────────────────────────────────
FROM node:18-alpine

LABEL maintainer="Sourabh Kulkarni <developer.sourabhk@gmail.com>"
LABEL description="Coming Soon page with Node.js email backend"

# Set working directory
WORKDIR /app

# Copy dependency manifest first (layer caching)
COPY package.json ./

# Install production dependencies only
RUN npm install --omit=dev

# Copy the rest of the project
COPY . .

# Create volume mount point for emails log persistence
RUN mkdir -p /app/data && touch /app/emails.txt

# Expose the server port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

# Start the server
CMD ["node", "server.js"]