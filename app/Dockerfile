# Stage 1: Build the Meteor 3.6.1 bundle
FROM geoffreybooth/meteor-base:3.6.1 AS builder

COPY ./package*.json /app/
WORKDIR /app
RUN meteor npm ci

COPY . /app
RUN meteor build --directory /bundle --server-only

# Stage 2: Install production server dependencies and run on Node 26
FROM node:26-bookworm-slim

ENV NODE_ENV=production
ENV PORT=3000

COPY --from=builder /bundle/bundle /built_app
WORKDIR /built_app/programs/server
RUN npm install --omit=dev

WORKDIR /built_app
EXPOSE 3000
CMD ["node", "main.js"]