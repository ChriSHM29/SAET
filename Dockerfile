FROM node:22-alpine AS frontend-build

WORKDIR /build/frontend-angular
COPY frontend-angular/package*.json ./
RUN npm ci
COPY frontend-angular/ ./
RUN npm run build

FROM node:22-alpine AS backend-build

WORKDIR /build/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/ ./
RUN npm run check

FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app/backend

COPY --from=backend-build /build/backend ./
COPY --from=frontend-build /build/frontend-angular/dist /app/frontend-angular/dist

EXPOSE 3015
CMD ["node", "server.js"]
