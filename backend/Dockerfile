# ============================================================
# Backend Dockerfile
# ============================================================
# IMPORTANT: Build context for this Dockerfile is the PROJECT ROOT,
# not the backend/ folder. This is because package.json, package-lock.json,
# node_modules, and .env all live at the root level.
#
# In docker-compose.yml, the build context is set to "." (root) and
# the dockerfile path points here: backend/Dockerfile
# ============================================================

# ============================================================
# Stage 1: Install Production Dependencies
# ============================================================
FROM node:18-alpine AS deps

WORKDIR /app

# Copy ONLY lock files first — Docker caches this layer.
# If package.json hasn't changed, npm ci won't re-run on rebuild.
# These are at the ROOT of the project (not backend/).
COPY package*.json ./

# Install only production dependencies (skips devDependencies
# like nodemon, eslint, etc. — not needed at runtime).
# npm ci is strict & reproducible — always preferred in Docker.
RUN npm ci --only=production

# ============================================================
# Stage 2: Final Lean Production Image
# ============================================================
FROM node:18-alpine AS production

# dumb-init is a minimal init system that:
#   - Properly forwards OS signals (SIGTERM) to Node.js
#   - Prevents zombie processes inside the container
#   - Enables graceful shutdowns (important for IBM Cloud)
RUN apk add --no-cache dumb-init

# Security: run as non-root user.
# Many cloud platforms (including IBM Cloud Code Engine) require this.
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

WORKDIR /app

# Copy production node_modules from the deps stage.
# Avoids a second npm install in the final image.
COPY --chown=nodejs:nodejs --from=deps /app/node_modules ./node_modules

# Copy the backend source code folder.
# The build context is the project root, so we copy backend/ into
# the container as backend/ preserving the import paths.
COPY --chown=nodejs:nodejs backend/ ./backend/

# Switch to non-root user.
USER nodejs

# The port your Express server listens on.
# Match this with what's in backend/server.js (commonly 5000 or 3000).
# Also update docker-compose.yml if you change this.
EXPOSE 3000

# NODE_ENV=production enables Express's production optimizations
# (disables stack traces in error responses, enables view caching, etc.)
ENV NODE_ENV=production

# dumb-init wraps the node process for proper signal handling.
# We launch server.js from its path relative to /app.
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "backend/server.js"]
