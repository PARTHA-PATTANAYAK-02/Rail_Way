<div align="center">

<img src="./public/favicon.svg" alt="Railo Logo" width="84" height="84" />

# Railo

### Live Indian Railways Tracker, Coach Blueprint & AI Travel Companion

A fast, installable **Full-Stack Progressive Web App (PWA)** built with **React 19**, **Vite 8**, **Tailwind CSS v4**, and a hardened **Node.js + Express 5 API Proxy** — keeping every API key 100% server-side.

<p>
  <img src="https://img.shields.io/badge/React-19.2-61DAFB?style=for-the-badge&logo=react&logoColor=0f172a" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-8.2-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Express-5.3-111827?style=for-the-badge&logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/PWA-Installable-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA Ready" />
  <img src="https://img.shields.io/badge/Gemini_AI-Enabled-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Gemini AI" />
</p>

<p>
  <a href="#-features">Features</a> •
  <a href="#-gallery">Gallery</a> •
  <a href="#-architecture">Architecture</a> •
  <a href="#-tech-stack">Tech Stack</a> •
  <a href="#-getting-started">Getting Started</a> •
  <a href="#-deploy-on-render">Deploy</a> •
  <a href="#-security">Security</a>
</p>

</div>

---

## ✨ Highlights

- **🔐 Zero Keys in Browser:** All RailRadar, RapidAPI, and Gemini secrets live strictly inside `server.js` behind validated, rate-limited `/api/*` proxy routes.
- **📱 Installable Offline PWA:** Generated manifest, custom icons, Workbox runtime caching, and an in-app **`Install`** button for Android, Chrome, and Edge.
- **🤖 Railo AI Assistant (Gemini):** Floating dual-theme assistant supporting **Banglish, বাংলা, हिन्दी & English**, voice input (`en-IN` / `bn-IN` / `hi-IN`), persistent chat history, one-click copy, and direct navigation pills.
- **🎨 Light & Dark Liquid Glass UI:** Smooth circular View Transition theme toggle, GPU-accelerated collapsible desktop sidebar, crisp mobile slide-over drawer, and full **EN / বাংলা / हिन्दी** language switching.
- **📸 26 Train Category Photos + Shareable Cards:** Authentic visuals across all 26 Indian Railways categories, dynamic result hero banners, and zero-dependency **1200×630 WhatsApp-ready PNG** snapshot exports.
- **⚡ Smart Quota Protection:** In-memory + `localStorage` TTL caching, in-flight request deduplication, shared alert fetching, and static snapshot fallback for category browsing.

---

## 🚀 Features

### 📡 Track
| Route | Feature | Description |
| --- | --- | --- |
| `/` | **Command Dashboard** | Live exception KPIs, analog IST clock with day progress, quick train launcher, pinned favorites & recent alerts feed |
| `/live` | **Live Train Status** | Real-time running position, delay status, station progress, photo hero banner, pin & PNG snapshot export |
| `/station` | **Station Board** | Live arrivals/departures with platform numbers, full station timetable, Open-Meteo weather & pin support |
| `/alerts` | **Live Alerts Hub** | Today's cancelled, partially cancelled, diverted & rescheduled trains with one-click **AI Alerts Digest** |
| `/route` | **GIS Route Map** | Interactive Leaflet GeoJSON route visualization with station stops and focus controls |

### 🧭 Plan
| Route | Feature | Description |
| --- | --- | --- |
| `/between` | **Trains Between Stations** | Search direct train services between any two Indian Railways stations |
| `/planner` | **Journey Planner** | Suggests 2-train connecting routes when no direct train fits |
| `/schedule` | **Timetable** | Full halting timetable, distances, reversal tags, return-train shortcut, photo banner & PNG export |
| `/delay` | **Delay & Punctuality Report** | Historical station-wise average delay bar chart, worst bottleneck stop & **Explain with AI** insight |
| `/explore` | **Train Categories Explorer** | Visual photo grid covering all 26 train types with highlighted counts, hero preview & offline fallback |
| `/trips` | **My Trips & Checklist** | 100% offline trip tracker with live 1-second boarding countdowns, reminder notifications & class-wise packing checklists (`1A`–`2S`) |

### 🎟️ Coach & Ticket
| Route | Feature | Description |
| --- | --- | --- |
| `/coaches` | **Coach Layout & Rake Viewer** | Multi-livery visual rake (Vande Bharat, Rajdhani, Shatabdi, Duronto, Tejas, Humsafar, EMU/MEMU & more) + top-down interactive berth blueprint |
| `/platform` | **Platform Positioning** | Station-specific coach position preview along the platform |
| `/pnr` | **PNR Status** | Live 10-digit PNR confirmation, coach/berth & chart lookup via RapidAPI proxy |
| `/seats` | **Seat Availability** | Class & quota availability calendar with RAC / WL predictions |
| `/fare` | **Fare Calculator** | Route-based General & Tatkal fare lookup |

---

## 🖼️ Gallery

Railo ships with bespoke scenic Indian Railways photography used across **Popular Train Cards**, **Train Categories Explorer (all 26 types)**, **Result Hero Banners**, **Saved Trains**, and **Shareable PNG Snapshots**:

| Rajdhani Express | Vande Bharat Express | Shatabdi Express |
| :---: | :---: | :---: |
| <img src="./public/trains/rajdhani.jpg" alt="Rajdhani Express" width="280" /> | <img src="./public/trains/vande-bharat.jpg" alt="Vande Bharat Express" width="280" /> | <img src="./public/trains/shatabdi.jpg" alt="Shatabdi Express" width="280" /> |

| Duronto Express | Superfast LHB Express | Train on Demand |
| :---: | :---: | :---: |
| <img src="./public/trains/duronto.jpg" alt="Duronto Express" width="280" /> | <img src="./public/trains/gitanjali.jpg" alt="Superfast Express" width="280" /> | <img src="./public/categories/train-on-demand.jpg" alt="Train on Demand" width="280" /> |

---

## 🏗️ Architecture

```mermaid
flowchart LR
    U["Browser / Installed PWA"] -->|"Static Assets + Offline Cache"| SW["Service Worker (Workbox)"]
    U -->|"Same-Origin /api/*"| S["Express 5 Proxy (server.js)"]
    U -->|"Live Weather"| OM["Open-Meteo API (No Key)"]

    S -->|"Bearer Key (Server Only)"| RR["RailRadar v1 API"]
    S -->|"Whitelisted Paths"| RA["RapidAPI IRCTC"]
    S -->|"Model Allowlist + Token Cap"| GM["Google AI Studio (Gemini)"]
```

- **Caching Strategy:**
  - `7 days` — `/lookup/trains`, `/lookup/stations`, `/lookup/trains/types`
  - `24 hours` — schedules (`haltsOnly`), coach layouts, delay reports, routes, station timetables, category filters
  - `15 minutes` — service exceptions & AI alert/delay summaries
  - `2 minutes` — station live board tab switches
  - `Always fresh` — live train GPS tracking (`/trains/:num/live`)

---

## 🧰 Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router v7, Tailwind CSS v4, Framer Motion, React Icons |
| **Maps & Visuals** | Leaflet, React Leaflet, HTML5 Canvas (PNG Snapshot Generator) |
| **PWA & Offline** | `vite-plugin-pwa`, Workbox Service Worker, `localStorage` & `sessionStorage` |
| **Backend Proxy** | Node.js, Express 5 (SPA serving + API proxy + rate limiting + security headers) |
| **APIs & AI** | RailRadar v1, RapidAPI IRCTC, Google AI Studio (Gemini Flash models), Open-Meteo |
| **Tooling** | ESLint 10, Web Speech API (Voice Input), Notification API (Trip Reminders) |

---

## 📁 Project Structure

```text
Rail_Way/
├── server.js                  # Express 5 API proxy, rate limiter & SPA static server
├── vite.config.js             # Vite + Tailwind v4 + dev /api proxy + PWA config
├── public/
│   ├── categories/            # 21 train category photos
│   ├── trains/                # 5 featured train livery photos
│   ├── icons/                 # 192x192 & 512x512 PWA app icons
│   ├── favicon.svg            # Railo brand mark
│   └── vande-bharat-bg.jpg    # Subtle full-page backdrop
└── src/
    ├── App.jsx                # Routing, splash screen & refresh skeleton loader
    ├── context/               # ThemeContext (Light/Dark) & LanguageContext (EN/BN/HI)
    ├── components/            # AppShell, RailoAIAssistant, CoachBlueprint, TrainRakeViewer,
    │                          # TrainPhotoBanner, FavoriteButton, MyFavoritesCard, WeatherWidget…
    ├── pages/                 # 16 feature pages + ErrorPage
    └── utils/                 # api.js, gemini.js, rapidApi.js, serverConfig.js,
                               # favorites.js, trips.js, snapshotCard.js, trainPhotos.js…
```

---

## 💻 Getting Started

### 1. Clone & Install

```bash
git clone https://github.com/PARTHA-PATTANAYAK-02/Rail_Way.git
cd Rail_Way
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your own keys:

```bash
cp .env.example .env
```

```env
RAILRADAR_API_KEY=your_railradar_api_key_here
RAPIDAPI_KEY=your_rapidapi_key_here
RAPIDAPI_HOST=irctc1.p.rapidapi.com
GEMINI_API_KEY=your_gemini_api_key_here
```

> **Note:** No `VITE_` prefix is needed — `server.js` loads these keys strictly on the server. (Legacy `VITE_*` names are also accepted as a local fallback.)

### 3. Run Locally

**Development (hot reload + live API proxy):**

```bash
# Terminal 1 — Backend API proxy on http://localhost:3001
npm run dev:server

# Terminal 2 — Vite frontend (proxies /api -> localhost:3001)
npm run dev
```

**Production preview (single server, matches Render):**

```bash
npm run build
npm start
```

### Available Scripts

| Command | Action |
| --- | --- |
| `npm run dev` | Start Vite dev server with HMR |
| `npm run dev:server` | Start Express proxy with `--watch` |
| `npm run build` | Build production bundle + PWA Service Worker to `dist/` |
| `npm start` | Start `server.js` serving both `dist/` and `/api/*` |
| `npm run lint` | Run ESLint across the project |

---

## ☁️ Deploy on Render

Railo deploys as a **single Render Web Service** (serving both the built React PWA and the secure `/api/*` proxy):

1. Push your repository to GitHub (confirm `.env` is ignored via `.gitignore`).
2. On [Render](https://render.com), click **New + → Web Service** and connect the repository.
3. Configure the service:
   - **Runtime:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/healthz`
4. Add **Environment Variables** (server-side only — no `VITE_` prefix):
   - `RAILRADAR_API_KEY`
   - `RAPIDAPI_KEY`
   - `RAPIDAPI_HOST` = `irctc1.p.rapidapi.com`
   - `GEMINI_API_KEY`
5. Click **Create Web Service** — HTTPS is provisioned automatically, enabling full **PWA Install** support on mobile and desktop.

Future `git push` commits auto-deploy seamlessly.

---

## 🛡️ Security

- **Zero secret exposure:** Built `dist/assets/*.js` contains zero API keys (only `/api/*` calls).
- **Safe config endpoint:** `GET /api/config` exposes only boolean availability flags (`railradar`, `rapidapi`, `gemini`).
- **Strict upstream guards:** Path-traversal blocking on `/api/railradar`, exact route allowlist on `/api/rapidapi`, model allowlist & `maxOutputTokens <= 600` cap on `/api/gemini`.
- **Rate limiting:** Built-in per-IP sliding-window limiter (`120 req/min` general API, `20 req/min` Gemini).
- **Hardened HTTP headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
- **XSS-safe AI rendering:** Zero `dangerouslySetInnerHTML`; internal navigation chips are strictly validated against whitelisted Railo routes.

---

<div align="center">

Built by **[Partha Pattanayak](https://github.com/PARTHA-PATTANAYAK-02)**

<sub>Live train status, fares, seats &amp; PNR data depend on upstream railway APIs and quota availability. AI responses provide travel tips only — always verify live operational updates inside Railo.</sub>

</div>
