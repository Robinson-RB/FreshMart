FROM node:20-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY src ./src
COPY public ./public
COPY scripts ./scripts
COPY test ./test
COPY db ./db

ENV NODE_ENV=production
EXPOSE 3000
USER node
CMD ["node", "src/server.js"]
