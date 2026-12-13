
# Backend Dockerfile
FROM node:22-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm install --omit=dev

# Copy backend source code
COPY . .

EXPOSE 5000

CMD ["npm", "start"]
