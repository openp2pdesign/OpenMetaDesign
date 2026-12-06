# syntax=docker/dockerfile:1
#
# OpenMetaDesign (Meteor 3) production image.
# Build from the repo root with the simple-chat submodule checked out:
#   git submodule update --init
#   docker compose build meteor
#
# Node version: the one Meteor bundles (`meteor node -v` in app/). Update it
# together with .meteor/release.
ARG NODE_VERSION=26.13.1

# --- 1. Build the Meteor bundle ----------------------------------------------
# Meteor is installed here at the release named in .meteor/release (there is
# no geoffreybooth/meteor-base image for every release). It runs natively on
# amd64 and arm64.
FROM node:${NODE_VERSION}-trixie AS build

ENV METEOR_ALLOW_SUPERUSER=1 \
    PATH=/root/.meteor:$PATH
WORKDIR /opt/src

COPY .meteor/release .meteor/release
RUN curl -fsSL "https://install.meteor.com/?release=$(cut -d@ -f2 .meteor/release)" | sh

# scripts/ holds the postinstall scripts (they copy the vendored CSS and the
# product's public files)
COPY package.json package-lock.json ./
COPY scripts scripts
RUN meteor npm ci

COPY . .
# The CSS copies are not in git, and COPY . . may bring stale local ones over
# the postinstall's: copy them again from node_modules
RUN meteor npm run copy-css
# The product's public files (imports/product/public/) to public/product/,
# served at /product/... (not in git either)
RUN meteor npm run copy-product-public
RUN test -f packages/simple-chat/package.js || { \
      echo "ERROR: app/packages/simple-chat is empty. Run 'git submodule update --init' first." >&2; \
      exit 1; }
RUN meteor build --directory /opt/bundle --server-only

# The server's own npm dependencies, installed with the image's Node (the
# same version as the runtime). The app's npm packages (bcrypt included) are
# already in programs/server/npm, built on this same platform.
WORKDIR /opt/bundle/bundle/programs/server
RUN npm install --omit=dev \
 && npm cache clean --force

# --- 2. Runtime ----------------------------------------------------------------
FROM node:${NODE_VERSION}-trixie-slim

ENV NODE_ENV=production \
    PORT=3000

COPY --from=build --chown=node:node /opt/bundle/bundle /opt/bundle

USER node
WORKDIR /opt/bundle
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:'+(process.env.PORT||3000)+'/', r => process.exit(r.statusCode < 500 ? 0 : 1)).on('error', () => process.exit(1))"

CMD ["node", "main.js"]
