![app/public/logo/OMD_logo_large.svg](app/public/logo/OMD_logo_large.png)

[![DOI](https://zenodo.org/badge/91899447.svg)](https://zenodo.org/badge/latestdoi/91899447)

A platform for the collaborative design and discussion of collaborative design processes.

## Requirements

- [Meteor](https://docs.meteor.com/about/install.html) 3.6.2 (the version is in `app/.meteor/release`). Meteor brings its own Node.js, 26.13.1 (`meteor node -v` in `app/`); you don't need to install Node separately for development.
- For production: Docker with Docker Compose (see below).

## Installation

Clone the repo with its submodules (the chat package `cesarve:simple-chat` is a git submodule in `app/packages/simple-chat`):

```
git clone --recurse-submodules https://github.com/openp2pdesign/OpenMetaDesign.git
```

If you already cloned the repo without `--recurse-submodules`, fetch the submodules from inside it:

```
git submodule update --init
```

Enter into the project

```
cd OpenMetaDesign
cd app
```

Install dependencies:

```
meteor npm install
```

Launch the project:

```
meteor run
```

Open a browser to [http://localhost:3000/](http://localhost:3000/)

Sign up to create the first account: the first user who registers gets the admin role, and can reach the Admin page from the navigation bar. Every user who registers after that gets the default role. Each user's avatar is set from their e-mail address with [Gravatar](https://gravatar.com) (an identicon if the address has no Gravatar).

Then, as admin, set the Google API key: the platform finds the coordinates of each activity's location (for the map) with Google's [Geocoding API](https://developers.google.com/maps/documentation/geocoding/get-api-key). Create an API key in the Google Cloud Console with the Geocoding API enabled, then open the Admin page, paste it into *Google's Geocoding API Key* under *Settings* and click *Save Changes*. Until a valid key is saved (a new installation starts with the placeholder `...`), saving an activity's location fails.

Stop `meteor run` before running `meteor npm install`: a rebuild in the middle of an install can stop the app.


## Production with Docker Compose

`docker-compose.yml` runs what a server needs for the app; LimeSurvey and Portainer are optional, each in its own file:

| File | Container | Image | What it is |
|---|---|---|---|
| `docker-compose.yml` | `openmetadesign-npm` | `jc21/nginx-proxy-manager:2.17.1` | Reverse proxy with Let's Encrypt certificates. The only service published on the host: ports 80 and 443, and its admin UI on port 81 for the host only |
| | `openmetadesign-meteor` | built from `app/Dockerfile` | OpenMetaDesign (Meteor 3.6.2 bundle on `node:26.13.1-trixie-slim`) |
| | `openmetadesign-mongo-meteor` | built from `mongo/` (`mongo:7.0.48`) | MongoDB for OpenMetaDesign |
| `docker-compose.limesurvey.yml` (optional) | `openmetadesign-limesurvey` | `martialblog/limesurvey:7.13.0-261130-apache` | LimeSurvey |
| | `openmetadesign-limesurvey-db` | `mariadb:11.4.14` | MariaDB for LimeSurvey |
| `docker-compose.portainer.yml` (optional) | `openmetadesign-portainer` | `portainer/portainer-ce:2.45.4` | Web UI for Docker, reached through the proxy |

The optional files add to the base file and don't work alone. Choose the files once, in `COMPOSE_FILE` in `.env` (separated by `:`), so that every `docker compose` command uses the same ones:

```
COMPOSE_FILE=docker-compose.yml                                   # the app only
COMPOSE_FILE=docker-compose.yml:docker-compose.limesurvey.yml:docker-compose.portainer.yml   # everything
```

(The same works with `-f` on each command: `docker compose -f docker-compose.yml -f docker-compose.limesurvey.yml up -d`.)

The databases are on an internal network, with no access to or from outside the stack. All images exist for amd64 and arm64.

### 1. Configure

From the repo root (with the submodule checked out, see above):

```
cp .env.example .env
```

Fill in `.env` (it is git-ignored: never commit it). `.env.example` marks each variable *required* or *optional*; the `LIMESURVEY_*` ones are required only with `docker-compose.limesurvey.yml`, and Portainer needs none. In particular:

- `COMPOSE_FILE`: the compose files to use (above).
- `METEOR_ROOT_URL` (and, with LimeSurvey, `LIMESURVEY_PUBLIC_URL`): the public addresses, e.g. `https://openmetadesign.example.org` and `https://survey.example.org`. Point each domain (and one for Portainer, if you use it, e.g. `docker.example.org`) to the server in DNS.
- Passwords: letters and digits only, as they go into a MongoDB connection URL. Generate them with `openssl rand -hex 24`.
- `MAIL_URL` (optional): SMTP for password-reset e-mails. Empty, e-mails are only printed in the log of `openmetadesign-meteor`.
- `LIMESURVEY_ENCRYPT_NONCE` and `LIMESURVEY_ENCRYPT_SECRET_BOX_KEY` (with LimeSurvey): LimeSurvey's data-encryption keys. Generate them once (`openssl rand -hex 24` and `openssl rand -hex 32`) and never change them afterwards, or encrypted survey data becomes unreadable. Keep a copy of `.env` with your backups.

**Moving an existing LimeSurvey deployment** that kept its keys in a `limesurvey_config` volume: before you update, copy the two keys from the running container into `.env`:

```
docker exec openmetadesign-limesurvey grep -E "encryptionnonce|encryptionsecretboxkey" application/config/security.php
```

`encryptionnonce` goes into `LIMESURVEY_ENCRYPT_NONCE`, `encryptionsecretboxkey` into `LIMESURVEY_ENCRYPT_SECRET_BOX_KEY`. After the update, check that existing surveys and responses open correctly; then the `limesurvey_config` volume is no longer used and can be removed (`docker volume ls` shows its full name, e.g. `openmetadesign_limesurvey_config`).

### 2. Start

```
docker compose up -d --build
docker compose ps
```

(with the files in `COMPOSE_FILE`). The first build downloads Meteor and takes a few minutes. Every service except the proxy and Portainer has a health check: wait until they are `healthy`.

### 3. Nginx Proxy Manager

Its admin UI listens on port 81 of the server only. Open it through an SSH tunnel from your computer:

```
ssh -L 8181:127.0.0.1:81 user@your-server
```

then go to [http://localhost:8181](http://localhost:8181) and create the admin account (the first visit asks for it). Add one *Proxy Host* per service you run, each with an SSL certificate from Let's Encrypt (*SSL* tab: *Request a new SSL Certificate*, *Force SSL*):

| Domain | Scheme | Forward hostname | Port | Options |
|---|---|---|---|---|
| OpenMetaDesign, e.g. `openmetadesign.example.org` | `http` | `openmetadesign-meteor` | `3000` | **Websockets Support on** (Meteor needs it) |
| LimeSurvey, e.g. `survey.example.org` | `http` | `openmetadesign-limesurvey` | `8080` | |
| Portainer, e.g. `docker.example.org` | `https` | `openmetadesign-portainer` | `9443` | Websockets Support on |

The domains must match `METEOR_ROOT_URL` and `LIMESURVEY_PUBLIC_URL` in `.env`.

### 4. First logins

- **OpenMetaDesign**: sign up; the first user becomes admin (see Installation above), then set the Geocoding API key.
- **LimeSurvey** (if you run it): log in at `https://survey.example.org/admin` with `LIMESURVEY_ADMIN_USER` and `LIMESURVEY_ADMIN_PASSWORD`, and change the password there (the values in `.env` are only used by the first installation).
- **Portainer** (if you run it): open its domain and create the admin user **within 5 minutes** of the container's first start. After that Portainer refuses the setup for security; restart it (`docker restart openmetadesign-portainer`) and try again. Portainer can control every container on the server: use a strong password.

### Backups

Back up the databases, the volumes with files, and `.env` (the LimeSurvey lines only if you run it). From the repo root:

```
# OpenMetaDesign (MongoDB)
docker exec openmetadesign-mongo-meteor sh -c 'mongodump --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --db "$MONGO_DB_NAME" --archive --gzip' > omd-mongo-$(date +%F).archive.gz

# LimeSurvey (MariaDB)
docker exec openmetadesign-limesurvey-db sh -c 'mariadb-dump -uroot -p"$MARIADB_ROOT_PASSWORD" --single-transaction "$MARIADB_DATABASE"' | gzip > limesurvey-db-$(date +%F).sql.gz

# LimeSurvey uploads, and Nginx Proxy Manager's settings and certificates
for v in limesurvey_upload npm_data npm_letsencrypt; do
  docker run --rm -v openmetadesign_$v:/data:ro -v "$PWD":/backup alpine tar czf /backup/$v-$(date +%F).tar.gz -C /data .
done
```

(The volume names start with the Compose project name, `openmetadesign`; `docker volume ls` lists them.) Restore:

```
docker exec -i openmetadesign-mongo-meteor sh -c 'mongorestore --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --archive --gzip --drop' < omd-mongo-YYYY-MM-DD.archive.gz
gunzip -c limesurvey-db-YYYY-MM-DD.sql.gz | docker exec -i openmetadesign-limesurvey-db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" "$MARIADB_DATABASE"'
```

### Updates

- **OpenMetaDesign**: `git pull`, `git submodule update --init`, then `docker compose up -d --build`.
- **Servers set up before the split into optional files** (one `docker-compose.yml` with everything): before the first `docker compose up` after the update, add to `.env` `COMPOSE_FILE=docker-compose.yml:docker-compose.limesurvey.yml:docker-compose.portainer.yml` (leave out what you don't run). The containers, volumes and data keep their names. Without it, Compose sees LimeSurvey and Portainer as orphan containers, and `--remove-orphans` would remove them (their volumes stay).
- **Other images**: change the pinned tag in the compose file (e.g. a newer `martialblog/limesurvey` `7.x-apache` tag), then `docker compose pull` and `docker compose up -d`. Back up first: LimeSurvey and MariaDB update their databases when they start. MongoDB must move one major version at a time (raising `featureCompatibilityVersion` after each), and the version must be supported by Meteor's MongoDB driver.
- **Meteor**: after `meteor update --release <version>` in `app/`, check `meteor node -v` and set the same Node version in `NODE_VERSION` at the top of `app/Dockerfile`.

### Local test without the proxy

`docker-compose.local.yml` publishes OpenMetaDesign on `127.0.0.1:3000` (`OMD_LOCAL_PORT` to change it). Set `METEOR_ROOT_URL=http://localhost:3000` in `.env`, then:

```
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build
```

With LimeSurvey, add its file and `docker-compose.limesurvey.local.yml`, which publishes it on `127.0.0.1:8080` (`LIMESURVEY_LOCAL_PORT`), and set `LIMESURVEY_PUBLIC_URL=http://localhost:8080`:

```
docker compose -f docker-compose.yml -f docker-compose.local.yml -f docker-compose.limesurvey.yml -f docker-compose.limesurvey.local.yml up -d --build
```

The nginx proxy starts too and takes ports 80 and 443; to start only the app and its database, name the service: `... up -d --build meteor`.

The development setup (`meteor run`) doesn't need Docker.

## Development

The project is structured with the help of [iron-cli](https://github.com/iron-meteor/iron-cli), but you do not need it to run the project, it's just for development.

## Research

### Previous work
Menichinelli, M. (2015). Open Meta-Design: Tools for Designing Collaborative Processes. In D. Bihanic (Ed.), *Empowering Users through Design: Interdisciplinary Studies and Combined Approaches for Technological Products and Services* (pp. 193–212). New York, NY: Springer.

### Ontology/Platform design

Menichinelli, M., & Valsecchi, F. (2016). The meta-design of systems: how design, data and software enable the organizing of open, distributed, and collaborative processes. In *6th IFDP - Systems & Design: Beyond Processes and Thinking* (pp. 518–537). Valencia: Editorial Universitat Politècnica de València. [https://doi.org/10.4995/IFDP.2016.3301](https://doi.org/10.4995/IFDP.2016.3301)

Menichinelli, M. (2018). Service design and activity theory for the meta-design of collaborative design processes. In *ServDes2018. Service Design Proof of Concept, Proceedings of the ServDes.2018 Conference, 18-20 June, Milano, Italy* (pp. 994–1008). Linköping, Sweden: Linköping University Electronic Press, Linköpings universitet. Retrieved from [http://www.ep.liu.se/ecp/article.asp?issue=150&article=083&volume=#](http://www.ep.liu.se/ecp/article.asp?issue=150&article=083&volume=#)

### Ontology/Platform Research Study

See also the questionnaire, the Jupyter Notebooks and charts on [https://github.com/openp2pdesign/OpenMetaDesignResearchStudy](https://github.com/openp2pdesign/OpenMetaDesignResearchStudy)

Menichinelli, M. (2019). A Research through Design Framework from the Evaluation of a Meta-Design Platform for Open and Collaborative Design and Making Processes. *Proceedings of the Design Society: International Conference on Engineering Design, 1*(1), 21–30. [https://doi.org/10.1017/dsi.2019.5](https://doi.org/10.1017/dsi.2019.5)



## License
[AGPL](https://github.com/openp2pdesign/OpenMetaDesign/blob/master/LICENSE)
