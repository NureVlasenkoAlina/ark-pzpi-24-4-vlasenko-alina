FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
# Залежності копіюються окремо, щоб не встановлювати їх після кожної зміни коду
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
# Застосунок працює без прав адміністратора та пише лише в ці папки
RUN mkdir -p certs backups iot-data && chown node:node certs backups iot-data
USER node
EXPOSE 3000 3443
CMD ["node", "src/server.js"]
