<div align="center">

# Clario

**From messy client briefs to approved proposals, trackable delivery plans, and controlled scope changes.**

A two-sided AI workspace built for both **developers** and **clients** — turning ambiguous project requests into structured requirements, versioned proposals, live delivery phases, and transacted scope change approvals.

[![Live Demo](https://img.shields.io/badge/Live_Demo-clario--weld--sigma.vercel.app-F97316?style=for-the-badge&logo=vercel&logoColor=white)](https://clario-weld-sigma.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Google Gemini](https://img.shields.io/badge/Gemini-Structured_JSON-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)

[Live Demo](https://clario-weld-sigma.vercel.app) · [How It Works](#-how-it-works) · [Features](#-features) · [Architecture](#-architecture--security) · [API Routes](#-api-reference) · [Setup](#-local-setup) · [Roadmap](#-round-3-roadmap)

</div>

---

## 🎯 The Problem & Why Clario

The original hackathon problem statement asked for a **static developer-only analyzer**: paste a client message, sort it into confirmed / unclear / missing requirements, and produce copyable follow-up questions.

In real freelance and agency projects, **analysis alone isn't enough**. Teams still lose days in scattered emails, unapproved scope creep, outdated proposals, and clients asking *"what's the status?"*

| Aspect | Static Analyzer (Original Scope) | **Clario (Two-Sided Platform)** |
| :--- | :--- | :--- |
| **Users** | Developer only | **Developer + Client** (zero-login client portals) |
| **Clarifications** | Copy-paste questions manually | Shareable 30-day tokenized form that syncs answers straight into the workspace |
| **Agreement** | None | **AI Proposal Generator**, versioning, client approval/revision loop & A4 PDF export |
| **Execution** | Stops after analysis | **Proposal-gated AI Planner** with phases, tasks, due dates & proposal drift detection |
| **Scope Changes** | Uncontrolled | **Quoted change orders** (`₹` cost, hours, extra days, tasks) with atomic approval |
| **Visibility** | Manual updates | **Private client progress portal**, phase acknowledgements & phase-grouped comments |

---

## 🔄 How It Works

```mermaid
flowchart LR
    A["1. Paste Client Brief"] --> B["2. AI Requirement Analyzer<br/>Confirmed · Unclear · Missing"]
    B --> C["3. Share Clarification Link<br/>Client answers without login"]
    C --> D["4. AI Proposal Generator<br/>Draft · Edit · Version"]
    D --> E["5. Client Proposal Review<br/>Approve or Request Changes"]
    E -- "Changes Requested" --> D
    E -- "Approved" --> F["Download A4 PDF<br/>Approval Record"]
    E -- "Approved" --> G["6. AI Project Planner<br/>Phases · Tasks · Due Dates"]
    G --> H["7. Client Progress Portal<br/>Progress · Comments · Sign-offs"]
    H --> I["8. Scope Change Requests<br/>Quote · Approve · Extend Deadline"]
    I -- "Approved (Transaction)" --> G
```

---

## ✨ Features

### Developer Workspace (`/dashboard`)
- **Authentication & Route Protection**: Email/Password and Google sign-in via Firebase Auth, with server-verified ID tokens on every private API route.
- **Project Management**: Create, search, filter by status (`Planning`, `Pending Approval`, `In Progress`, `Completed`), track progress, and **cascade-delete** projects (cleaning up analyses, proposals, plans, client responses, and share links).
- **AI Requirement Analyzer** (`/dashboard/analyzer`):
  - Parses raw client briefs (up to 12,000 characters) using Gemini structured JSON output into `summary`, `confirmed` (with exact excerpts), `unclear`, and `missing` items.
  - Resizable split-pane workspace, inline insight tabs, editable analysis, draft/approved status, and Firestore persistence.
- **AI Proposal Workspace** (`/dashboard/proposals`):
  - Drafts client-ready proposals (`title`, `summary`, `scope`, `deliverables`, `timeline`, `estimatedCost`, `assumptions`) grounded in the brief, analysis, imported client answers, and revision feedback.
  - Full draft editing, version history, and shareable client approval links.
  - **Approved Proposal PDF Export**: Generates a styled, multi-page A4 approval record PDF via `jsPDF` (only enabled once client-approved).
- **Proposal-Gated AI Project Planner** (`/dashboard/planner`):
  - Unlocked only after a client approves a proposal.
  - Generates sequential phases and actionable tasks from the approved scope, with drag-free reorder controls, due dates, overdue detection, task status tracking, project insights, and **Markdown plan export**.
  - **Optimistic concurrency** (`revision` checks) prevents overwriting concurrent edits.
  - **Proposal-fingerprint drift detection** (SHA-256 hash of approved proposal fields) flags when a newer proposal revision changes the scope.
- **Feedback Hub** (`/dashboard/feedback`):
  - Unified inbox showing items needing action (*To estimate*, *Unanswered comments*, *Waiting on client*) across all phases.
  - Phase-grouped comment threads and scope change quoting (hours, rate, extra days, task list), revision requests, or declines.

### Zero-Login Client Portals (`/client/...`)
Clients **never need to create an account**. Every link uses a cryptographically random 32-byte token (stored only as a SHA-256 hash, valid for 30 days).

- **Clarification Form** (`/client/requirements/[token]`): Displays unclear and missing questions grouped cleanly; submissions sync back to the developer's analyzer and proposal generator.
- **Proposal Review** (`/client/proposals/[token]`): Lets the client **Approve** the proposal or **Request Changes** with written feedback that feeds directly into the next AI proposal version.
- **Progress Portal** (`/client/progress/[token]`): Shows live overall progress, phase completion states, due dates, developer–client comment threads, one-click phase acknowledgements, and scope change requests/approvals.

### AI Resilience & Guardrails
- **Multi-model fallback**: Analysis and proposal drafting use `gemini-3.8-flash` with exponential retry/backoff on transient `408`/`429`/`5xx` errors and automatic fallback to `gemini-3.5-flash-lite`.
- **Deterministic starter fallbacks**: If Gemini is rate-limited or unavailable, analysis, proposal drafting, and planning degrade gracefully to structured starter outputs so users are never blocked.
- **Usage & throttling controls**: Per-user rate limiting on analysis and plan drafting, plus a Firestore-transactional daily AI credit cap (`40/day`) on plan drafting.

---

## 🏗 Architecture & Security

```mermaid
flowchart TB
    subgraph Client ["Browser (Next.js App Router + React 19)"]
        DEV["Developer Dashboard<br/>(/dashboard/*)"]
        CLI["Client Portals<br/>(/client/*/token)"]
    end

    subgraph Server ["Vercel Serverless (Node.js 24.x)"]
        API["Next.js Route Handlers<br/>(/api/*)"]
        ADM["Firebase Admin SDK<br/>(ID Token & Token Hash Check)"]
        GEM["Google Gemini SDK<br/>(Structured JSON + Fallbacks)"]
    end

    subgraph Data ["Firebase"]
        AUTH["Firebase Auth"]
        FS["Cloud Firestore<br/>(Strict Security Rules)"]
    end

    DEV -- "Bearer ID Token" --> API
    DEV -- "Owner-scoped reads/writes" --> FS
    DEV --> AUTH
    CLI -- "32-byte URL Token" --> API
    API --> ADM
    API --> GEM
    ADM --> FS
```

### Security Highlights
- **Zero-trust client tokens**: Random 32-byte `base64url` tokens are never stored in plaintext — only their **SHA-256 hash** is stored with a 30-day expiry. Clarification links also support explicit revocation (`DELETE /api/projects/[projectId]/client-link`).
- **Locked Admin-only collections**: `clientAccess`, `clientResponses`, and `proposalAccess` explicitly deny all direct client read/write access in [`firestore.rules`](./firestore.rules); `plans`, `usage`, and `proposals` are default-deny and accessed exclusively through Firebase Admin SDK routes.
- **Prompt-injection mitigation**: Every untrusted input (client briefs, clarification answers, revision feedback, approved proposals) is wrapped in XML-style delimiter tags with explicit instructions to treat contents as data, never instructions.
- **Strict schema & payload validation**: Request body byte limits (`8 KB`–`256 KB`), strict ID/token regex validation, and output schema/length validation before persisting AI results.
- **Atomic scope change execution**: Approving a quoted scope change runs inside a single Firestore transaction that updates the change status, appends a new phase, increments plan `revision`, and extends the project deadline.
- **Serverless compatibility**: Uses a scoped npm override (`jwks-rsa > jose@4.15.9`) to avoid an `ERR_REQUIRE_ESM` crash from `firebase-admin@14.7.0` / `jwks-rsa@4.1.0` / `jose@6` on Vercel's Node.js 24 runtime.

---

## 🔌 API Reference

<details>
<summary><b>Click to expand all 11 API route handlers (19 endpoints)</b></summary>

### Authenticated Developer Routes (`Authorization: Bearer <Firebase ID Token>`)

| Method | Route | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/analyze-requirements` | Analyze raw client brief via Gemini (with fallback model & starter fallback) |
| `DELETE` | `/api/projects/[projectId]` | Cascade-delete project, analyses, proposals, plans, responses, and access tokens |
| `POST` | `/api/projects/[projectId]/client-link` | Generate/refresh 30-day private client clarification link |
| `DELETE` | `/api/projects/[projectId]/client-link` | Revoke active client clarification link |
| `GET` | `/api/projects/[projectId]/client-responses` | Fetch client clarification responses for a project |
| `GET` | `/api/projects/[projectId]/proposals` | Load brief, analysis context, responses, and proposal versions |
| `POST` | `/api/projects/[projectId]/proposals` | Draft a new AI proposal (optionally incorporating answers & revision feedback) |
| `PATCH` | `/api/projects/[projectId]/proposals/[proposalId]` | Update a draft proposal |
| `POST` | `/api/projects/[projectId]/proposals/[proposalId]` | Perform proposal lifecycle actions |
| `POST` | `/api/projects/[projectId]/proposals/[proposalId]/share` | Publish proposal and generate 30-day client review link |
| `GET` | `/api/projects/[projectId]/plan` | Fetch saved plan, comments, change orders, and proposal drift metadata |
| `PUT` | `/api/projects/[projectId]/plan` | Save phases/tasks with optimistic concurrency & proposal fingerprint check |
| `POST` | `/api/projects/[projectId]/plan` | Draft AI plan, generate progress link, reply to comments, or quote/revise/decline changes |

### Zero-Login Tokenized Client Routes

| Method | Route | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/client/requirements/[token]` | Load project questions for the clarification form |
| `POST` | `/api/client/requirements/[token]` | Submit client clarification answers |
| `GET` | `/api/client/proposals/[token]` | Load shared proposal for client review |
| `POST` | `/api/client/proposals/[token]` | Approve proposal or request changes with feedback |
| `GET` | `/api/client/progress/[token]` | Load project progress, phases, comments, and change requests |
| `POST` | `/api/client/progress/[token]` | Acknowledge phase completion, post comments, request/resubmit or approve/reject changes |

</details>

---

## 🛠 Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js `16.5.3` (App Router, Turbopack, Cache Components, Partial Prefetching) |
| UI & Styling | React `19.3.1`, TypeScript `5`, Tailwind CSS `4.3.3`, Base UI `1.10`, Lucide Icons |
| Auth & Database | Firebase `13.5.1` (Auth + Cloud Firestore), Firebase Admin SDK `14.7.0` |
| AI | Google Gemini (`@google/genai` `3.12.0` — `gemini-3.8-flash` + `gemini-3.5-flash-lite`) |
| Document Export | `jsPDF` `4.2.1` (multi-page A4 approved PDF) + Markdown plan download |
| Hosting & Runtime | Vercel Serverless (`nodejs24.x`) |

---

## 📁 Project Structure

<details>
<summary><b>Click to expand directory layout</b></summary>

```text
Clario/
├── app/
│   ├── (auth)/                  # /login, /signup
│   ├── api/                     # Route handlers (developer + tokenized client APIs)
│   ├── client/                  # Zero-login portals: requirements, proposals, progress
│   ├── dashboard/               # overview, projects, analyzer, proposals, planner, feedback, settings, help
│   └── page.tsx                 # Public landing page
├── components/
│   ├── auth/                    # Auth provider, forms, route guards
│   ├── clario/                  # Shell, overview, analyzer, proposal workspace, clarification panel
│   ├── client/                  # Client requirement form & proposal review UI
│   ├── landing/                 # Landing page sections & nav
│   ├── plan/                    # Planner, phase editor, insights, feedback hub, change orders, threads
│   └── ui/                      # Shared button primitives
├── lib/
│   ├── firebase/                # Client SDK, Admin SDK, auth/project/analysis helpers
│   ├── gemini/                  # Structured JSON prompts for analysis, proposals & plan drafting
│   ├── proposals/               # Types & jsPDF approved proposal exporter
│   ├── approved-proposal.ts     # SHA-256 proposal fingerprinting
│   ├── changes.ts               # Scope change state machine
│   ├── client-requirements.ts   # Token generation, hashing, validation & bounded JSON reader
│   ├── plan.ts / plan-types.ts  # Phase/task helpers, progress & deadline math
│   ├── rate-limit.ts            # Per-route in-memory rate limiter
│   └── usage.ts                 # Firestore-transactional daily AI credit cap
└── firestore.rules              # Security rules for user, project, analysis & locked collections
```

</details>

---

## 🚀 Local Setup

### Prerequisites
- **Node.js `24.x`** (see `engines` in [`package.json`](./package.json))
- A **Firebase** project (with Email/Password & Google Auth and Cloud Firestore enabled)
- A **Google AI Studio** API key (`GEMINI_API_KEY`)

### 1. Clone & install
```bash
git clone <your-repo-url>
cd Clario
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local` and fill in your credentials (**never commit `.env.local`**):

| Variable | Scope | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Client | Firebase web app API key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Client | Firebase Auth domain |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Client | Firebase project ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Client | Firebase storage bucket |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Client | Firebase messaging sender ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Client | Firebase web app ID |
| `FIREBASE_ADMIN_PROJECT_ID` | Server only | Service account project ID |
| `FIREBASE_ADMIN_CLIENT_EMAIL` | Server only | Service account email |
| `FIREBASE_ADMIN_PRIVATE_KEY` | Server only | Service account private key (with `\n` escapes) |
| `GEMINI_API_KEY` | Server only | Google AI Studio API key (never prefix with `NEXT_PUBLIC_`) |
| `GEMINI_MODEL` | Server (optional) | Primary Gemini model (defaults to `gemini-3.8-flash`) |
| `GEMINI_ANALYSIS_FALLBACK_MODEL` | Server (optional) | Fallback model for analysis (defaults to `gemini-3.5-flash-lite`) |
| `GEMINI_PROPOSAL_FALLBACK_MODEL` | Server (optional) | Fallback model for proposals (defaults to `gemini-3.5-flash-lite`) |

### 3. Deploy Firestore rules & run locally
Deploy [`firestore.rules`](./firestore.rules) to your Firebase project, then run:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Verification commands
```bash
npm run lint
npx tsc --noEmit
npm run build
```

---

## ⚠️ Known Limitations

We believe in being transparent about current MVP boundaries:

- **Notifications bell is static**: Shows *"You're all caught up"* — live in-app and email alerts are planned for Round 3.
- **Polling instead of real-time push**: Feedback Hub and client progress views refresh every 20 seconds rather than via WebSockets/`onSnapshot`.
- **Read-only Settings page**: Displays account name and email without profile, hourly rate, or currency editing yet.
- **Single currency for change orders**: Scope change quotes are formatted in INR (`₹`).
- **Latin-1 PDF rendering**: `jsPDF`'s built-in Helvetica font replaces non-Latin-1 symbols (such as `₹` or emojis) with `?`.
- **In-memory rate limiting & partial credit cap**: Rate limiters reset across serverless cold starts, and the 40/day Firestore AI credit cap currently applies to plan drafting only.
- **Single-owner projects**: Each project belongs to one `ownerUid` (no team collaboration roles yet).
- **Token-possession client links**: Proposal and progress links have no optional email OTP/passcode yet.

---

## 🗺 Round 3 Roadmap

1. **Real-Time Collaboration & Event-Driven Notifications** — Replace 20s polling and the static bell with live updates, an unread notification center, and transactional email alerts (e.g., Resend) for client answers, proposal approvals, comments, and scope changes.
2. **Evidence Verification, Multi-Currency & Unicode PDFs** — Server-side verification of AI-extracted requirement quotes against the original brief, conflict detection across client answers, selectable currencies (`INR`/`USD`/`EUR`/`GBP`), and embedded Unicode fonts so `₹` and international scripts render cleanly in PDFs.
3. **Workspace Controls & Production Security** — Editable settings (default hourly rate, currency, PDF branding), a unified link-management panel (instant revoke + optional passcode/OTP), distributed rate limiting and AI credit tracking across *all* three AI routes, plus explicit Firestore rules entries and audit logging.

---

<div align="center">

Built with **Next.js**, **Firebase**, and **Google Gemini** to bring clarity to both sides of software delivery.

</div>
