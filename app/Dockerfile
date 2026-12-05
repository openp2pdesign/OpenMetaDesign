# syntax=docker/dockerfile:1
#
# OpenMetaDesign (Meteor 2.16) production image.
# Build from the repo root with the simple-chat submodule checked out:
#   git submodule update --init
#   docker compose build meteor

# --- 1. Build the Meteor bundle ----------------------------------------------
# geoffreybooth/meteor-base is published for amd64 only. The bundle it builds
# is plain JavaScript, so on arm64 hosts this stage runs emulated and the
# native npm modules are installed for the target platform in stage 2.
FROM --platform=linux/amd64 geoffreybooth/meteor-base:2.16 AS build

ENV METEOR_ALLOW_SUPERUSER=1
WORKDIR /opt/src

COPY package.json package-lock.json ./
RUN meteor npm ci

COPY . .
RUN test -f packages/simple-chat/package.js || { \
      echo "ERROR: app/packages/simple-chat is empty. Run 'git submodule update --init' first." >&2; \
      exit 1; }
RUN meteor build --directory /opt/bundle --server-only

# --- 2. Install the server's npm dependencies for the target platform --------
# Native modules (fibers, bcrypt) are built or downloaded here for the target
# platform: fibers has no prebuilt arm64 binary. The full (non-slim) node image
# already ships python3, make and g++ (Debian 11's archive no longer serves
# them through apt), and uses the same Debian release as the runtime image.
FROM node:14.21.3-bullseye AS deps

COPY --from=build /opt/bundle/bundle /opt/bundle
WORKDIR /opt/bundle/programs/server
RUN npm install --production --unsafe-perm \
 && npm cache clean --force

# --- 3. Runtime ----------------------------------------------------------------
FROM node:14.21.3-bullseye-slim

ENV NODE_ENV=production \
    PORT=3000

COPY --from=deps --chown=node:node /opt/bundle /opt/bundle

USER node
WORKDIR /opt/bundle
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:'+(process.env.PORT||3000)+'/', r => process.exit(r.statusCode < 500 ? 0 : 1)).on('error', () => process.exit(1))"

CMD ["node", "main.js"]
