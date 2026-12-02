![app/public/logo/OMD_logo_large.svg](app/public/logo/OMD_logo_large.png)

[![DOI](https://zenodo.org/badge/91899447.svg)](https://zenodo.org/badge/latestdoi/91899447)

A platform for the collaborative design and discussion of collaborative design processes.

## Installation

### Prerequisites
* **Meteor 3.6.1** (includes Node.js 26)
* **MongoDB** (managed automatically by Meteor during local development)

### Local Setup

1. Clone the repo:
   ```bash
   git clone [https://github.com/openp2pdesign/OpenMetaDesign.git](https://github.com/openp2pdesign/OpenMetaDesign.git)
   ```

2. Enter into the project:
   ```bash
   cd OpenMetaDesign/app
   ```

3. Install dependencies:
   ```bash
   meteor npm install
   ```

4. Launch the project:
   ```bash
   meteor run
   ```

5. Open a browser to [http://localhost:3000/](http://localhost:3000/)

---

## Docker Compose

The platform can also be launched in production with Docker Compose. The compose stack includes:
* **OpenMetaDesign (Meteor 3.6.1)** — main web application (internal port `3000`)
* **MongoDB 8.0** — database for Meteor (internal port `27017`, not exposed publicly)
* **LimeSurvey & MariaDB 11** — survey platform (internal port `8080`) and its relational database
* **Portainer CE** — Docker container, stack, and volume management UI (internal port `9443`)
* **Nginx Proxy Manager (NPM)** — reverse proxy and automated Let's Encrypt SSL certificates (ports `80`, `81`, `443`)

### 1. Configure `.env`

Create a `.env` file in the root directory (next to `docker-compose.yml`) and replace **every** placeholder password with strong random values before starting the containers:

```env
# MongoDB & Meteor
MONGO_ROOT_USERNAME=admin
MONGO_ROOT_PASSWORD=change_me_mongo_root
MONGO_APP_USERNAME=openmetadesign
MONGO_APP_PASSWORD=change_me_mongo_app
MONGO_DB_NAME=meteor
METEOR_ROOT_URL=[https://yourdomain.com](https://yourdomain.com)

# LimeSurvey & MariaDB
LIMESURVEY_DB_NAME=limesurvey
LIMESURVEY_DB_USER=limesurvey
LIMESURVEY_DB_PASSWORD=change_me_ls_db
LIMESURVEY_DB_ROOT_PASSWORD=change_me_ls_root
LIMESURVEY_ADMIN_USER=admin
LIMESURVEY_ADMIN_PASSWORD=change_me_ls_admin
LIMESURVEY_ADMIN_NAME=Administrator
LIMESURVEY_ADMIN_EMAIL=admin@example.com
```

> **Note:** Ensure `.env` is listed in `.gitignore` so credentials are never committed, and use alphanumeric characters in passwords to avoid shell or PHP config escaping issues.

### 2. Build and Launch

```bash
docker compose up -d --build
```

The compose file is targeted for production; for local development, running Meteor directly is enough.

### 3. Configure SSL & Domains (Nginx Proxy Manager)

1. Point DNS `A` records for your domains/subdomains (e.g., `yourdomain.com`, `surveys.yourdomain.com`, `portainer.yourdomain.com`) to your server's IP address.
2. Open Nginx Proxy Manager at `http://<SERVER_IP>:81` (default credentials: `admin@example.com` / `changeme`, then update your email and password immediately).
3. Add a **Proxy Host** for each service and request a **Let's Encrypt SSL certificate** (enable **Force SSL**):
   * **Meteor:** `yourdomain.com` → `http` → `meteor` : `3000` *(enable **Websockets Support**)*
   * **LimeSurvey:** `surveys.yourdomain.com` → `http` → `limesurvey` : `8080`
   * **Portainer:** `portainer.yourdomain.com` → `https` → `portainer` : `9443` *(enable **Websockets Support**)*

### 4. Portainer Initial Setup Token

When starting a fresh Portainer instance, Portainer requires a **Setup Token** (within an initial 5-minute setup window) before you can create the first administrator user:

1. **Retrieve the setup token from the Portainer container logs:**
   ```bash
   docker logs openmetadesign-portainer
   ```
   Look for the log entry containing the setup token (or initial setup message).
2. **Complete the initial setup in the browser:**
   * Open `https://portainer.yourdomain.com` (via your Nginx Proxy Manager proxy host).
   * Paste the **Setup Token** from the container logs when prompted, then create your administrator username and password.
3. **If the initial setup window times out:**
   * Restart the Portainer container to generate a new setup window/token and check the logs again:
     ```bash
     docker restart openmetadesign-portainer
     docker logs openmetadesign-portainer
     ```
   * See the official [Portainer Setup Token FAQ](https://docs.portainer.io/faqs/installing/setup-token) for more details.

### 5. Production Server Hardening (Manual Host Steps)

Perform these steps on the Ubuntu server (e.g., DigitalOcean Droplet) after deploying the containers:

1. **Add Swap Memory (essential on 2 GB RAM servers):**
   Running six containers plus Docker builds on a 2 GB server can trigger the Linux Out-Of-Memory (OOM) killer. Add a persistent 2 GB swap file:
   ```bash
   fallocate -l 2G /swapfile
   chmod 600 /swapfile
   mkswap /swapfile
   swapon /swapfile
   echo '/swapfile none swap sw 0 0' >> /etc/fstab
   ```
   *(For active production traffic, upgrade the server to at least **4 GB RAM / 2 vCPUs**.)*

2. **Configure Firewall Rules:**
   In your cloud provider's firewall (e.g., DigitalOcean **Networking → Firewalls**) or `ufw`:
   * Allow inbound TCP **22** (SSH), **80** (HTTP), and **443** (HTTPS) from all sources.
   * Restrict inbound TCP **81** (Nginx Proxy Manager admin UI) to **your own IP address only** (or close port `81` publicly and access it over an SSH tunnel: `ssh -L 8181:localhost:81 root@<SERVER_IP>`).
   * Keep ports `3000`, `8080`, `9443`, and `27017` closed externally—they are only accessible inside Docker's internal network.

3. **Enforce SSH Key-Only Authentication:**
   Once your SSH public key is added to `~/.ssh/authorized_keys`, disable password logins:
   ```bash
   sed -i 's/^#*PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
   systemctl restart ssh
   ```

4. **Enable Automated Backups:**
   Enable your cloud provider's automated server backups (e.g., DigitalOcean Weekly/Daily Backups) and schedule a daily cron job (`crontab -e`) to run the database backup commands below.

---

## Backup & Local Restore

All persistent data is stored in named Docker volumes (`mongo`, `limesurvey_db`, `limesurvey_upload`, `limesurvey_config`, `portainer_data`, `npm_data`, `npm_letsencrypt`).

### Database Dumps (Cross-Platform)

1. **Create compressed database dumps on the server:**
   ```bash
   set -a && source .env && set +a
   mkdir -p backups

   # Meteor (MongoDB)
   docker exec openmetadesign-mongo-meteor mongodump \
     --username "$MONGO_ROOT_USERNAME" \
     --password "$MONGO_ROOT_PASSWORD" \
     --authenticationDatabase admin \
     --db "$MONGO_DB_NAME" \
     --gzip \
     --archive > backups/meteor_$(date +%Y%m%d).archive.gz

   # LimeSurvey (MariaDB)
   docker exec openmetadesign-limesurvey-db mariadb-dump \
     -u root \
     -p"$LIMESURVEY_DB_ROOT_PASSWORD" \
     --single-transaction --routines --triggers \
     "$LIMESURVEY_DB_NAME" | gzip > backups/limesurvey_$(date +%Y%m%d).sql.gz
   ```

2. **Download the backups to your local computer:**
   ```bash
   scp -r root@<SERVER_IP>:/home/OpenMetaDesign/backups ./openmetadesign-backups
   ```

3. **Restore locally:**
   ```bash
   set -a && source .env && set +a

   # Meteor (MongoDB)
   docker exec -i openmetadesign-mongo-meteor mongorestore \
     --username "$MONGO_ROOT_USERNAME" \
     --password "$MONGO_ROOT_PASSWORD" \
     --authenticationDatabase admin \
     --drop --gzip --archive < ./openmetadesign-backups/meteor_YYYYMMDD.archive.gz

   # LimeSurvey (MariaDB)
   gunzip -c ./openmetadesign-backups/limesurvey_YYYYMMDD.sql.gz | \
     docker exec -i openmetadesign-limesurvey-db mariadb \
     -u root -p"$LIMESURVEY_DB_ROOT_PASSWORD" "$LIMESURVEY_DB_NAME"
   ```

### Full Volume Archives (Same CPU Architecture)

To archive the raw Docker volumes directly, stop the stack briefly so database files flush cleanly to disk:

```bash
mkdir -p volume-backups
docker compose stop

for vol in mongo limesurvey_db limesurvey_upload limesurvey_config portainer_data; do
  FULL_VOL=$(docker volume ls -q | grep "_${vol}$")
  docker run --rm \
    -v "${FULL_VOL}:/source:ro" \
    -v "$(pwd)/volume-backups:/backup" \
    alpine tar czf "/backup/${vol}.tar.gz" -C /source .
done

docker compose start
```

---

## Development

The project is built with **Meteor 3.6.1** (using native `async`/`await`), **React 18**, **React Router 6**, **Bootstrap 5**, and **D3 v7**. Earlier versions were structured with the help of [iron-cli](https://github.com/iron-meteor/iron-cli), which is no longer required.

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