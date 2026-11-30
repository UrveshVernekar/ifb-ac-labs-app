# IFB AC Labs - Docker Deployment Guide

This project includes a production-ready, multi-stage Docker setup with automated MySQL database initialization, enabling one-click deployment anywhere without manual configuration.

---

## Architecture Overview

```
+-------------------------------------------------------------+
|                      Host Machine                           |
|                                                             |
|   Port 3000 (HTTP)                     Port 3307 (MySQL)    |
|       │                                    │                |
|       ▼                                    ▼                |
|   ┌───────────────────────┐            ┌────────────────┐   |
|   │   ifb-ac-labs-app     │            │ ifb-ac-labs-db │   |
|   │ (Next.js 16 Standalone│            │  (MySQL 8.0)   │   |
|   │   Node 20 Alpine)     │            │                │   |
|   └───────────┬───────────┘            └────────┬───────┘   |
|               │                                 │           |
|               └──────► ifb_ac_labs_network ◄────┘           |
|                     (Internal db:3306)                      |
|                                                ▲            |
|                                                │            |
|                                        ┌───────┴────────┐   |
|                                        │  ifb_db_data   │   |
|                                        │(Docker Volume) │   |
|                                        └────────────────┘   |
+-------------------------------------------------------------+
```

- **`ifb-ac-labs-app` (Web Application):**
  - Ultra-lightweight Next.js production container built with `output: "standalone"`.
  - Runs on Alpine Linux as a non-root `nextjs` user for security.
  - Automatically connects to the database via internal Docker network (`db:3306`).
- **`ifb-ac-labs-db` (Database):**
  - Official MySQL 8.0 container configured with `utf8mb4` character set.
  - Auto-initializes `lab_db` with all tables, constraints, users, and master data from `/docker-entrypoint-initdb.d/`.
  - Persists data in a dedicated named Docker volume (`ifb_ac_labs_db_data`).
  - Forwarded to host port `3307` to avoid conflicts with any local MySQL running on port 3306.

---

## Quick Start (Deploy in 1 Command)

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) (v20.10+)
- [Docker Compose](https://docs.docker.com/compose/) (v2.0+)

### 1. Clone & Enter Directory
```bash
git clone <repository-url>
cd ifb-ac-labs-app
```

### 2. Verify or Customize `.env` (Optional)
The project comes pre-configured with a `.env` file. You can adjust ports or credentials if needed:
```bash
# Copy example if setting up on a fresh machine
cp .env.example .env
```

### 3. Build & Launch Containers
```bash
docker compose up -d --build
```
*Or using npm:*
```bash
npm run docker:up
```

### 4. Access the Application
Open your browser and navigate to:
```
http://localhost:3000
```

Default credentials:
- **Super Administrator:** `urvesh_vernekar@ifbglobal.com` / `Admin@123`
- **QA HOD:** `gaurav_guleria@ifbglobal.com` / `Ifbgoa123$#`
- **Lab Incharge (DQA):** `rohit_hadapad@ifbglobal.com` / `Ifbgoa123$#`
- **Lab Incharge (DQA):** `sanket_shetkar@ifbglobal.com` / `Ifbgoa123$#`
- **R&D Engineer:** `rnd_user@example.com` / `Ifbgoa123$#`
- **Logistics PIC:** `logistics_user@example.com` / `Ifbgoa123$#`
- **Lab Technician:** `lab_user@example.com` / `Ifbgoa123$#`
- **Inspection Operator:** `inspection_user@example.com` / `Ifbgoa123$#`
- **Test Requestor:** `requestor_user@example.com` / `Ifbgoa123$#`

---

## Configuration Reference (`.env`)

| Variable | Default Value | Description |
|---|---|---|
| `PORT` | `3000` | Host port mapped to the web application |
| `DB_HOST` | `db` | Database hostname (use `db` for containerized MySQL) |
| `DB_PORT` | `3306` | Internal MySQL port |
| `DB_USER` | `iotacuser` | Application MySQL user |
| `DB_PASSWORD` | `Iot@2026#$` | Application MySQL password |
| `DB_NAME` | `lab_db` | Application database name |
| `DB_PORT_FORWARD` | `3307` | Host port exposed for direct DB client access |
| `JWT_SECRET` | *(Random 32+ char string)* | Secret key for signing JWT session tokens |

---

## Common Management Commands

### View Live Container Logs
```bash
docker compose logs -f
# Or for the app only:
docker compose logs -f app
```

### Check Container Status
```bash
docker compose ps
```

### Stop Containers
```bash
docker compose down
```

### Restart Containers
```bash
docker compose restart
```

### Rebuild After Code Changes
```bash
docker compose up -d --build
```

### Reset Database to Clean Initial State
If you ever need to reset the database volume and re-run initial scripts from scratch:
```bash
docker compose down -v
docker compose up -d --build
```
*(Warning: `-v` removes the persistent volume `ifb_ac_labs_db_data`)*

---

## Connecting External Database Tools

To connect external tools (such as MySQL Workbench, DBeaver, or VS Code Database Client) to the containerized database:
- **Host:** `localhost` (or server IP)
- **Port:** `3307` *(mapped to container port 3306)*
- **User:** `iotacuser`
- **Password:** `Iot@2026#$`
- **Database:** `lab_db`

---

## Deploying to a Remote Server / VPS (Ubuntu / Debian / Cloud)

1. **Install Docker & Docker Compose on the server:**
   ```bash
   curl -fsSL https://get.docker.com -o get-docker.sh && sh get-docker.sh
   ```
2. **Transfer or clone the project repository onto the server:**
   ```bash
   git clone <repo-url> /opt/ifb-ac-labs-app
   cd /opt/ifb-ac-labs-app
   ```
3. **Start the containers in detached mode:**
   ```bash
   docker compose up -d --build
   ```
4. **Configure Firewall / Reverse Proxy (Nginx / Caddy):**
   Forward port 80/443 to `http://127.0.0.1:3000`.
