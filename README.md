# ZEKKO

A real-time multiplayer coding arena and 3D space-hangar game where pilots debug broken systems, race rivals in live 1v1 duels, survive escalating code anomalies, and rescue failing orbital modules inside an isolated execution sandbox.

---

## Tech Stack

### Frontend
![Next.js](https://img.shields.io/badge/Next.js_15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-88CE02?style=for-the-badge&logo=greensock&logoColor=black)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-443E38?style=for-the-badge&logo=react&logoColor=white)
![Monaco Editor](https://img.shields.io/badge/Monaco_Editor-007ACC?style=for-the-badge&logo=visualstudiocode&logoColor=white)

### Backend & Execution
![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=for-the-badge&logo=socketdotio&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis_7-DC382D?style=for-the-badge&logo=redis&logoColor=white)
![BullMQ](https://img.shields.io/badge/BullMQ-CC2927?style=for-the-badge&logo=redis&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

---

## Architecture

Zekko is structured as an npm workspace monorepo separating the 3D web client, the real-time NestJS API, the sandboxed execution worker, and shared domain packages.

```text
+-------------------------------------------------------------------+
|                        apps/web (Next.js 15)                      |
|  3D Hangar (R3F / Three.js)  |  Monaco Editor  |  Socket.IO Client|
+---------------------------------+---------------------------------+
                                  | HTTP + WebSockets
                                  v
+-------------------------------------------------------------------+
|                        apps/api (NestJS)                          |
|  Auth (JWT) | Duel & Co-op Gateways | Boss | Survival | Community |
|  Tournaments | Leaderboard | GitHub Import | ORBIT AI | Prisma    |
+----------------+----------------------------------+---------------+
                 |                                  |
                 v                                  v
+--------------------------------+   +------------------------------+
|     PostgreSQL 16 (Prisma)     |   |        Redis 7 (BullMQ)      |
+--------------------------------+   +--------------+---------------+
                                                    |
                                                    v
                                     +------------------------------+
                                     |    apps/worker (Sandbox)     |
                                     | Isolated Vitest Test Runner  |
                                     +------------------------------+
```

---

## Game Modes & Features

| Mode / Feature | Route | Description |
| :--- | :--- | :--- |
| **Cinematic Hangar Sequence** | `/` | Five-scene interactive 3D entry sequence (`Scene01` through `Scene05`) leading into matchmaking and mode selection. |
| **Debug Duel & Bug Hunt** | `/duel`, `/arena/[matchId]` | Real-time 1v1 competitive debugging over Socket.IO with live battle lanes, public/hidden test suites, and match replays (`/replay/[matchId]`). |
| **Code Survival** | `/survival` | Escalating waves of broken code modules against a ticking integrity timer. |
| **Boss Fight** | `/boss` | Multi-phase high-difficulty engineering encounters. |
| **Co-op Rescue** | `/coop` | Shared real-time multiplayer debugging scenarios over WebSockets. |
| **Solo Campaign** | `/campaign`, `/campaign/[id]` | Curated progressive missions with post-mission debriefs and ORBIT AI progressive hints. |
| **Community Issues** | `/community`, `/community/create` | Player-submitted debugging challenges (`COMMUNITY_FIX` and `COMMUNITY_FIX_DUEL`) with GitHub import, secret scanning, and author review workflows. |
| **Hangar & Ship Lab** | `/hangar`, `/ship-lab` | Pilot rank progression (`CADET` to `GALACTIC_LEGEND`) and interactive 3D Interceptor inspection. |
| **Tournaments & Leaderboard** | `/tournaments`, `/leaderboard` | Competitive brackets and global pilot rankings. |

---

## Repository Structure

```text
zekko/
├── apps/
│   ├── web/                  # Next.js 15 frontend, Three.js scenes, Monaco editor
│   ├── api/                  # NestJS REST API, Socket.IO gateways, Prisma schema & seed
│   └── worker/               # BullMQ worker executing untrusted submissions in Vitest
├── packages/
│   ├── shared/               # Shared TypeScript types (modes, ranks, community, execution)
│   └── challenges/           # Curated campaign, boss fight, and co-op scenario definitions
├── docker-compose.yml        # Local PostgreSQL 16 and Redis 7 services
├── tsconfig.base.json        # Shared TypeScript compiler configuration
└── package.json              # Root npm workspace scripts
```

---

## Local Development

### Prerequisites

- **Node.js** 20+ and **npm**
- **Docker** and **Docker Compose** (for PostgreSQL 16 and Redis 7)

### 1. Start Databases

```bash
docker compose up -d
```

This starts `zekko-postgres` on port `5432` and `zekko-redis` on port `6379`.

### 2. Install Dependencies & Configure Environment

```bash
npm install
cp .env.example .env
```

### 3. Push Schema & Seed Data

```bash
npm run db:push
npm run db:seed
```

### 4. Start All Services

```bash
npm run dev
```

This runs `@zekko/api` (port `4000`), `@zekko/worker`, and `@zekko/web` (port `3000`) concurrently.

- Web client: `http://localhost:3000`
- API server: `http://localhost:4000`

---

## Environment Variables

Configure these in `.env` (see `.env.example`):

| Variable | Default | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | `postgresql://zekko:zekko_dev_password@localhost:5432/zekko?schema=public` | PostgreSQL connection string for Prisma. |
| `REDIS_URL` | `redis://localhost:6379` | Redis connection string for BullMQ and Socket.IO/state. |
| `JWT_SECRET` | `zekko-super-secret-dev-key-change-in-production` | Secret key used to sign JWT auth tokens. |
| `JWT_EXPIRES_IN` | `7d` | JWT expiration duration. |
| `API_PORT` | `4000` | Port for the NestJS API server. |
| `WEB_URL` | `http://localhost:3000` | Allowed CORS origin for `apps/api`. |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | Public base URL of `apps/api` used by `apps/web`. |
| `NEXT_PUBLIC_WS_URL` | `http://localhost:4000` | Public Socket.IO URL of `apps/api` used by `apps/web`. |
| `SANDBOX_TIMEOUT_MS` | `8000` | Execution timeout per submission in `apps/worker`. |
| `SANDBOX_MAX_OUTPUT_BYTES` | `65536` | Maximum captured stdout/stderr size per job. |
| `OPENAI_API_KEY` | `""` | Optional key for ORBIT AI hints (falls back to curated hints if unset). |
| `GEMINI_API_KEY` | `""` | Optional key for ORBIT AI hints (falls back to curated hints if unset). |

---

## Workspace Scripts

Run from the repository root:

| Script | Description |
| :--- | :--- |
| `npm run dev` | Start API, worker, and web app concurrently in watch mode. |
| `npm run dev:web` | Start only `@zekko/web` on port `3000`. |
| `npm run dev:api` | Start only `@zekko/api` on port `4000`. |
| `npm run dev:worker` | Start only `@zekko/worker`. |
| `npm run build` | Build `@zekko/shared`, `@zekko/challenges`, `@zekko/api`, `@zekko/worker`, and `@zekko/web`. |
| `npm run db:push` | Push the Prisma schema to PostgreSQL. |
| `npm run db:seed` | Seed initial challenge and database records. |

---

## Deployment Notes

- **Frontend (`apps/web`)**: Deploy on **Vercel** with Root Directory set to `apps/web`. Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WS_URL` to your hosted API URL.
- **Backend & Worker (`apps/api`, `apps/worker`)**: Deploy as persistent Node services (e.g., Railway, Render, or Fly.io) alongside managed **PostgreSQL** and **Redis**, since WebSocket gateways and BullMQ workers require long-running processes. Set `WEB_URL` on `apps/api` to your Vercel domain for CORS.
