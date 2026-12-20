FROM node:22-slim

WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
RUN npm run mobile:prepare

EXPOSE 3000
CMD ["node", "src/server/cli.js"]
