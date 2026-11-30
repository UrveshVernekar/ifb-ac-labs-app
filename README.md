# IFB AC Labs Management System

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-16.4-black?style=for-the-badge&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19.3-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)

**Enterprise Laboratory Testing, Requisition Lifecycle, and Quality Assurance Portal**  
*Developed for the Air Conditioner Division · IFB Industries Ltd.*

</div>

---

## Table of Contents

- [Overview](#overview)
- [Key Features & Modules](#key-features--modules)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Role-Based Access Control (RBAC)](#role-based-access-control-rbac)
- [Default Seed Accounts](#default-seed-accounts)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Local Development Setup](#local-development-setup)
  - [Docker Production Deployment](#docker-production-deployment)
- [Environment Configuration](#environment-configuration)
- [Database Auto-Provisioning & Utilities](#database-auto-provisioning--utilities)
- [Repository Directory Structure](#repository-directory-structure)
- [Security & Compliance](#security--compliance)
- [Authors & Maintenance](#authors--maintenance)

---

## Overview

The **IFB AC Labs Management System** is a unified multi-laboratory operations platform designed to digitize, streamline, and govern end-to-end testing workflows for Air Conditioners (IDU & ODU systems). From engineering requisition intake and multi-tier stage-gate approvals to shop-floor chamber scheduling, real-time delay logging, shipping drop test compliance, and quality Non-Conformance Reporting (NCR), the system acts as the digital backbone for IFB's testing facilities.

### Core Objectives
- **Zero Paperwork:** Complete digital intake with sample barcode tracking, serial tagging, and BOM part capture.
- **Enforced Governance:** Multi-tier stage-gate approval workflows (HOD, R&D, Logistics) with transparent cycle histories and audit trails.
- **Chamber Optimization:** Real-time visibility into test facilities, calorimeter lines, psychrometric chambers, and anechoic labs with delay bottleneck logging.
- **Quality Compliance:** Structured pre-test inspections, standardized shipping/drop test verification with photographic proof slots, and CAPA-driven NCR tracking.

---

## Key Features & Modules

### 1. Test Requisition Lifecycle (`/requests`, `/requests/raise`)
- **Intake Form:** Structured submission for product models or component-level parts.
- **Sample Tracking:** Captures Indoor Unit (IDU) and Outdoor Unit (ODU) serial barcodes and prototype reservation codes.
- **Test Matrix Selection:** Select from 55+ pre-configured tests (Cooling Capacity, High Ambient 58°C, Max Operating Conditions, Noise/Sound Power, Safety, Drop Tests, etc.).
- **Draft Autosave & Revision:** Requisitioners can draft, revise parameters, update bill of materials, and submit officially to initiate review.

### 2. Multi-Tier Stage-Gate Approvals (`/approvals`)
- **Automated Workflow Routing:** Submissions route dynamically to designated PICs:
  1. **QA HOD:** Initial engineering sanity review and test authorization.
  2. **R&D Design:** Verification of test conditions, design margins, and special instructions.
  3. **Logistics & Stores:** Physical sample receipt confirmation, warehouse stock posting, and transit handover.
- **Decision Engine:** Approve, Return with comments for clarification, or Reject with full cycle-history tracking.

### 3. Shop-Floor Chamber Scheduling (`/calendar`)
- **Visual Schedule Board:** Interactive facility timelines across Kinte, H&C Line 1, H&C Line 2, and specialized rigs.
- **Chamber State Machine:** Tracks execution states (`planned`, `inprogress`, `ended`, `done`).
- **Delay Analytics & Logs:** Technicians log test interruptions, power fluctuations, component failures, or equipment maintenance with duration metrics.

### 4. Test Execution & Shop-Floor Operations (`/my-tests`, `/live`)
- **Technician Execution Workbench:** Assigned technicians inspect running chamber parameters, log run metrics, upload raw instrumentation outputs, and record PASS/FAIL decisions with technical notes.
- **Sample Physical Receiving:** Storage in-charge verifies incoming physical units against requisition serial tags before testing starts.

### 5. Receiving & Pre-Test Inspection (`/inspection`)
- **Pre-Test Visual & Electrical Checklist:** Standard checkpoints covering body panel fit, earthing continuity, wiring harness integrity, gas pressure, and packaging condition.
- **Finding Logs:** Record minor and major observations prior to chamber mounting.

### 6. Shipping & Transit Drop Test Engine (`/shipping`)
- **Drop Sequence Protocols:** Systematic sequence testing (Bottom, Edges, Corners, Top faces) adhering to transit drop test standards.
- **Slot-Based Photo Verification:** Dedicated upload slots for packaging condition, unpackaged unit inspects, critical components, and rating plate evidence.
- **Export & Print Ready:** One-click generation of formalized shipping drop test certificates.

### 7. Non-Conformance Reporting & CAPA (`/ncr`)
- **Quality Defect Escalation:** Issue NCRs directly from failed tests or receiving observations.
- **Containment & Root Cause:** Classify defect types (Electrical, Mechanical, Performance, Safety), severity (Critical, Major, Minor), root cause analysis, containment actions, and corrective action (CAPA) verification.

### 8. Long-Term Model Baselines & Degradation Trends (`/trends`)
- **Baseline Comparison:** Compare tested ISEER, Cooling Capacity, Power Factor, and Annual Power Consumption (CSEC) against model design baselines.
- **Trend Charts:** Visualize historical variations across test runs and batches.

### 9. Enterprise Administration & Governance (`/admin`)
- **User Management:** Create, edit, activate/deactivate accounts with auto-generated enterprise-grade passwords.
- **Role Assignments:** Assign primary system roles and laboratory affiliations.
- **Role Simulation (Super Admin Only):** Real-time role impersonation to inspect workflows from any persona's perspective.
- **Audit Trails:** Immutable logging of user creations, password resets, status changes, and critical workflow events.

---

## System Architecture

```
+-----------------------------------------------------------------------------------+
|                                  Client Browser                                    |
|                       (Next.js App Router UI / React 19)                           |
+------------------------------------------+----------------------------------------+
                                           │  HTTPS / REST / JSON
                                           ▼
+-----------------------------------------------------------------------------------+
|                        Next.js 16 Standalone Application                          |
|                                                                                   |
|  ┌─────────────────────┐   ┌───────────────────────────┐   ┌───────────────────┐  |
|  │  Client Components  │   │  API Handlers & Security  │   │ Instrumentation   │  |
|  │  - Dashboard        │   │  - /api/auth (JWT)        │   │ - Server Startup  │  |
|  │  - Requisitions     │◄─►│  - /api/requests          │   │ - Auto-Provision  │  |
|  │  - Calendar         │   │  - /api/calendar          │   │   Verification    │  |
|  │  - Admin & Users    │   │  - /api/ncr, /api/trends  │   └─────────┬─────────┘  |
|  └─────────────────────┘   └─────────────┬─────────────┘             │            |
+------------------------------------------┼───────────────────────────┼────────----+
                                           │  MySQL Connection Pool    │
                                           ▼                           ▼
+-----------------------------------------------------------------------------------+
|                            MySQL 8.0 Engine (`lab_db`)                            |
|                                                                                   |
|  - 39 Base Tables (Normalized Master Data + Transactional Workflow Entities)      |
|  - 8 Materialized / Virtual Analytical Views                                      |
|  - Stored Procedures: `sp_create_test_request`, `sp_evaluate_request_approval`,   |
|                       `sp_log_schedule_delay`, etc.                               |
|  - Sequences: Zero-padded daily request numbering (`DQA/AC/DDMMYY/00001`)         |
+-----------------------------------------------------------------------------------+
```

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend Framework** | [Next.js 16](https://nextjs.org/) (App Router, Turbopack, React Server Components) |
| **UI Library & Components** | [React 19](https://react.dev/), [@base-ui/react](https://base-ui.com/), [Lucide React](https://lucide.dev/) |
| **Styling & Theming** | [Tailwind CSS v4](https://tailwindcss.com/), [next-themes](https://github.com/pacocoursey/next-themes) (Dark / Light Mode support) |
| **Backend & Routing** | Next.js API Route Handlers with connection pooling via `mysql2/promise` |
| **Security & Auth** | [Jose](https://github.com/panva/jose) (JWT stateless token verification), [bcryptjs](https://github.com/dcodeIO/bcrypt.js) |
| **Spreadsheet Utilities** | [XLSX (SheetJS)](https://sheetjs.com/) for test report imports and data exports |
| **Database** | [MySQL 8.0](https://www.mysql.com/) (InnoDB, Foreign Key Constraints, Cascading Rules, Triggers, Views) |
| **Containerization** | Docker multi-stage build (`node:20-alpine`), Docker Compose v2 |

---

## Role-Based Access Control (RBAC)

The portal implements an 8-tier role hierarchy:

| Role Code | Role Name | Key Responsibilities |
|---|---|---|
| `SUPER_ADMIN` | **Super Admin** | Full governance: manage users, configure labs, audit logs, and simulate any system role. |
| `HOD` | **QA HOD** | Head of Department: requisitions approval stage 1, lab-wide schedule oversight, policy control. |
| `INC` | **Lab Incharge** | Chamber custody: facility bookings, schedule timeline control, test final sign-off, force-close overrides. |
| `RD` | **R&D Engineer** | Requisitions approval stage 2, design compliance review, model specification parameter validation. |
| `TECH` | **Lab Technician** | Chamber operations: execution run logging, live test telemetry, delay tracking, measured summary input. |
| `OPR` | **Inspection Operator** | Quality gates: incoming physical sample checks, serial tag verification, pre-test safety checklist. |
| `LOG` | **Logistics PIC** | Requisitions approval stage 3: physical unit dispatch/intake, stores warehouse inventory posting. |
| `REQ` | **Test Requestor** | Engineering submission: drafting requisitions, barcode input, selecting required test matrices. |

---

## Default Seed Accounts

The system automatically initializes the following production seed accounts in `user_master` and `lab_user_role`:

| User Identity | Employee Code | Work Email | System Role | Password |
|---|---|---|---|---|
| **Urvesh Vernekar** | `10010082` | `urvesh_vernekar@ifbglobal.com` | `SUPER_ADMIN` | `Admin@123` |
| **Gaurav Guleria** | `10007532` | `gaurav_guleria@ifbglobal.com` | `HOD` (QA HOD) | `Ifbgoa123$#` |
| **Rohit Hadapad** | `10010834` | `rohit_hadapad@ifbglobal.com` | `INC` (Lab Incharge) | `Ifbgoa123$#` |
| **Sanket Shetkar** | `10008904` | `sanket_shetkar@ifbglobal.com` | `INC` (Lab Incharge) | `Ifbgoa123$#` |
| **R&D User** | `20000001` | `rnd_user@example.com` | `RD` (R&D Engineer) | `Ifbgoa123$#` |
| **Logistics User** | `20000002` | `logistics_user@example.com` | `LOG` (Logistics PIC) | `Ifbgoa123$#` |
| **Lab User** | `20000003` | `lab_user@example.com` | `TECH` (Lab Technician) | `Ifbgoa123$#` |
| **Inspection User** | `20000004` | `inspection_user@example.com` | `OPR` (Inspection Operator) | `Ifbgoa123$#` |
| **Requestor User** | `20000005` | `requestor_user@example.com` | `REQ` (Test Requestor) | `Ifbgoa123$#` |

> [!NOTE]
> All users can authenticate immediately upon initialization. The Super Admin can reset credentials or create additional employees through the **User Management** portal (`/admin`).

---

## Getting Started

### Prerequisites
- **Node.js:** v20.x or v22.x LTS installed
- **Package Manager:** npm (v10+)
- **Database:** MySQL 8.0 server (local, centralized server, or containerized via Docker)
- **Containerization (Optional):** Docker Desktop or Docker Engine v20.10+ & Docker Compose v2+

---

### Local Development Setup

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd ifb-ac-labs-app
   ```

2. **Install project dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment settings:**
   Create a `.env` file in the project root:
   ```ini
   PORT=3000
   DB_HOST=10.0.7.25          # Or localhost / 127.0.0.1
   DB_PORT=3306
   DB_USER=iotacuser
   DB_PASSWORD="Iot@2026#$"   # Double quotes preserve special characters
   DB_NAME=lab_db
   JWT_SECRET=ifb-ac-labs-super-secret-jwt-key-2026-production-token-hash
   ```

4. **Launch the development server:**
   ```bash
   npm run dev
   ```
   Navigate to [http://localhost:3000](http://localhost:3000). On first launch, the built-in startup provisioner will automatically check the database and create the schema if it does not exist.

---

### Docker Production Deployment

The project includes an optimized multi-stage `Dockerfile` and `docker-compose.yml` for turnkey container deployment.

#### Deployment Options:

#### Option A: Connected to Centralized Database (e.g. `10.0.7.25`)
Set `DB_HOST=10.0.7.25` in `.env` and start only the application service:
```bash
# 1. Build the standalone image
docker compose build app

# 2. Run the application container in background
docker compose up -d app

# 3. Stream container logs
docker compose logs -f app
```

#### Option B: Fully Self-Contained (App + Local MySQL 8.0 Container)
Uncomment the `db` dependency in `docker-compose.yml`, set `DB_HOST=db`, and run:
```bash
docker compose up -d --build
```
This spins up both the Next.js app and a dedicated MySQL 8.0 container initialized from `docker/initdb/01-init.sql`.

---

## Environment Configuration

All configurable parameters are centralized in `.env` (refer to `.env.example`):

| Variable | Default Value | Description |
|---|---|---|
| `PORT` | `3000` | Host port exposed for the web application (e.g. `3000`, `5000`) |
| `DB_HOST` | `db` / `10.0.7.25` | Hostname or IP of the MySQL database server |
| `DB_PORT` | `3306` | MySQL port (standard `3306`) |
| `DB_USER` | `iotacuser` | MySQL database user |
| `DB_PASSWORD` | `"Iot@2026#$"` | MySQL password (wrapped in quotes to handle `#` or `$` symbols) |
| `DB_NAME` | `lab_db` | Application database schema name |
| `DB_PORT_FORWARD` | `3307` | Host port mapped to the MySQL container (prevents port 3306 conflicts) |
| `JWT_SECRET` | *(Random 32+ char key)* | Cryptographic secret for signing and verifying JWT session tokens |

---

## Database Auto-Provisioning & Utilities

### 1. Automated Provisioning (`src/lib/db-init.ts`)
The application features automatic self-healing database initialization:
- When the container boots, `src/instrumentation.ts` inspects `information_schema.tables` on the target database server.
- If `lab_db` is missing or has fewer than 40 tables, it executes `CREATE DATABASE IF NOT EXISTS lab_db` and loads the clean master schema from [docker/initdb/01-init.sql](file:///D:/Projects/AC%20Apps/ifb-ac-labs-app/docker/initdb/01-init.sql).
- Automatically handles foreign key resolution (`FOREIGN_KEY_CHECKS = 0;`) and builds all **47 tables and views**, triggers, and stored procedures.

### 2. Clean-Slate Reset Script (`npm run db:clean`)
For staging environments or testing cycles, a clean-slate utility is provided:
```bash
npm run db:clean
```
- Truncates all transactional data (`test_request`, `schedule_block`, `ncr_record`, `shipping_report`, `audit_log`, etc.).
- Preserves all **Master Data** (`user_master`, `role_master`, `lab_master`, `lab_facility`, `test_master`, etc.).
- Resets sequence counters in `app_sequence` so subsequent requisitions cleanly restart numbering at `00001`.

---

## Repository Directory Structure

```
ifb-ac-labs-app/
├── docker/
│   └── initdb/
│       └── 01-init.sql            # Master database schema dump (47 tables & views)
├── public/
│   └── images/                    # Static brand logos and UI assets
├── scripts/
│   ├── clean-slate.js             # Staging clean-slate database reset script
│   └── clean-slate.sql            # SQL clean-slate truncate script
├── src/
│   ├── app/                       # Next.js 16 App Router Routes
│   │   ├── (auth)/login/          # Enterprise Authentication Portal
│   │   ├── admin/                 # User Governance & RBAC Management
│   │   ├── approvals/             # Multi-Tier Stage-Gate Approval Drawer
│   │   ├── calendar/              # Shop-Floor Facility Gantt & Scheduler
│   │   ├── inspection/            # Pre-Test & Receiving Inspection
│   │   ├── library/               # Test Reports & Document Archives
│   │   ├── live/                  # Live Chamber Telemetry & Run State
│   │   ├── my-tests/              # Assigned Execution Runs for Technicians
│   │   ├── ncr/                   # Non-Conformance Reporting (CAPA)
│   │   ├── requests/              # Requisition Management & Intake Wizard
│   │   ├── shipping/              # Drop & Transit Test Report Generator
│   │   ├── trends/                # Degradation Trends & Baseline Graphs
│   │   └── api/                   # RESTful API Endpoints (RBAC-protected)
│   ├── components/                # Modular UI Component Library
│   │   ├── admin/                 # User CRUD & Reset Password Modals
│   │   ├── approvals/             # Approval Drawers & Decision Dialogs
│   │   ├── calendar/              # Schedule Grid & Delay Reason Loggers
│   │   ├── common/                # Tables, Modals, Forms, Themes
│   │   ├── layout/                # Responsive Sidebar & Top Header
│   │   ├── rbac/                  # Permission Guards & Protected Elements
│   │   └── ui/                    # Base UI Primitives (Select, Dialog, etc.)
│   ├── hooks/                     # Custom React Hooks (`useAuth`, `useNotification`)
│   ├── lib/                       # Core Utilities
│   │   ├── auth.ts                # JWT Token Generation & Password Verification
│   │   ├── db.ts                  # MySQL Connection Pool & Query Wrapper
│   │   ├── db-init.ts             # Automated Database Provisioning Engine
│   │   └── rbac.ts                # Permission Matrices & Role Definitions
│   ├── providers/                 # React Context Providers (Auth, Theme, Notifications)
│   ├── types/                     # TypeScript Interfaces & Global Enums
│   └── instrumentation.ts         # Server Lifecycle & DB Healthcheck Hook
├── .dockerignore
├── .env.example                   # Environment variable template
├── docker-compose.yml             # Docker Compose orchestration
├── Dockerfile                     # Multi-stage production container build
├── next.config.ts                 # Next.js configuration (Standalone Output)
├── package.json                   # Dependencies and scripts
└── README.md                      # Project documentation
```

---

## Security & Compliance

- **Stateless Authentication:** Secure JWT session tokens stored in `httpOnly`, `SameSite=Lax` cookies, immune to client-side XSS access.
- **Enterprise Password Policy:** Enforced criteria requiring 8+ characters, mixed case, numeric values, and special symbols.
- **Role Isolation:** Every API endpoint validates credentials and permissions against the active JWT payload before executing database queries.
- **Immutable Audit Trail:** Critical events (user status changes, administrative password resets, stage-gate decisions) are logged permanently to `audit_log`.
- **Non-Root Execution:** The production Docker container executes under a dedicated unprivileged user (`nextjs:nodejs`, UID 1001).

---

## Authors & Maintenance

Developed with ❤️ by the **IIoT Team**  
**IFB Industries Ltd. – AC Division**  
Goa, India

*For technical inquiries or feature requests, contact [urvesh_vernekar@ifbglobal.com](mailto:urvesh_vernekar@ifbglobal.com).*
