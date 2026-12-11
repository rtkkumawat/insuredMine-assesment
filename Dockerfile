FROM node:20-slim

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY data ./data
RUN mkdir -p uploads && chown -R node:node /app

USER node
EXPOSE 3000

CMD ["node", "src/monitor.js"]
