
FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production

# Copy dependency manifests
COPY package*.json ./

# Install production dependencies only
RUN npm ci --omit=dev

# Copy backend source code
COPY . .

# Backend default port
EXPOSE 5000

# Start Wanderlust API
CMD ["npm", "start"]
