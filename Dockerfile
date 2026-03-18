FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json tsconfig.json prisma.config.ts ./
COPY prisma/ ./prisma/

RUN npm ci

COPY src/ ./src/

RUN npm run build
RUN npx prisma generate

FROM node:20-alpine

WORKDIR /app

COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/prisma.config.ts ./

EXPOSE 3000

ENTRYPOINT ["node", "dist/server.js"]
