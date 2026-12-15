FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY deploy/geo/gateway.cjs deploy/geo/update.cjs ./
USER node
EXPOSE 8090
CMD ["node", "gateway.cjs"]
