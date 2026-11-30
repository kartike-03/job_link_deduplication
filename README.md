# Job Link Deduplicator

A full-stack app for submitting job posting URLs, normalizing them, and detecting
duplicates. It strips tracking parameters (`utm_*`, `fbclid`, `gclid`, Indeed's
`from`/`vjs`, etc.), normalizes URLs, and groups links that point to the same job
so you only review each posting once. Records that can't be fully processed are
surfaced in a review queue.

## Tech Stack

| Layer | Stack |
|-------|-------|
| **Frontend** | React 19, Vite |
| **Backend** | Node.js, Express 5 |
| **Database** | PostgreSQL (`pg`) |
| **Scraping** | Playwright, Cheerio |

## Project Structure

```
job-link-deduplicator/
├── backend/
│   ├── src/
│   │   ├── server.js            # Express app entry point
│   │   ├── routes/              # submissions, jobs, review
│   │   ├── services/            # business logic
│   │   ├── database/            # PostgreSQL pool, JSON store, migration
│   │   └── utils/urlUtils.js    # URL validation & normalization
│   └── package.json
├── frontend/                    # React + Vite client
├── docs/
└── infrastructure/
```

## Prerequisites

- Node.js 18+
- A PostgreSQL database (connection string)

## Getting Started

### 1. Clone

```bash
git clone https://github.com/kartike-03/job_link_deduplication.git
cd job_link_deduplication
```

### 2. Backend

```bash
cd backend
npm install

# Create your env file from the template and fill in real values
cp .env.example .env
```

Set the following in `backend/.env`:

| Variable | Description | Example |
|----------|-------------|---------|
| `PORT` | Port the API listens on | `5000` |
| `DATABASE_URL` | PostgreSQL connection string | `postgres://user:pass@host:5432/db` |
| `NODE_ENV` | Environment | `development` |

Start the server:

```bash
npm run dev    # with nodemon (auto-reload)
# or
npm start      # production
```

The API runs at `http://localhost:5000`.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server prints a local URL (default `http://localhost:5173`).

## API Endpoints

Base URL: `http://localhost:5000`

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | API status |
| `GET` | `/api/health` | Health check |
| `POST` | `/api/submissions` | Submit job links for processing |
| `GET` | `/api/submissions` | List all submissions |
| `GET` | `/api/submissions/:id` | Get a submission's details |
| `GET` | `/api/jobs` | List all unique jobs |
| `GET` | `/api/jobs/duplicates` | List detected duplicate jobs |
| `GET` | `/api/jobs/:id` | Get a job's details |
| `GET` | `/api/review` | List incomplete records needing review |
| `PATCH` | `/api/review/:id` | Update a record's review status |

## How Deduplication Works

URLs are normalized before comparison (`backend/src/utils/urlUtils.js`):

1. Validate protocol/host (HTTP/HTTPS only, no credentials in URL).
2. Strip URL fragments (`#...`).
3. Remove tracking query params (`utm_*`, `fbclid`, `gclid`, `li_fat_id`,
   Indeed's `from`/`vjs`/`advn`, and others).
4. Sort remaining query params for consistent ordering.
5. Trim trailing slashes.

Two links that normalize to the same URL are treated as the same job.

## Scripts

**Backend**
- `npm run dev` — start with nodemon
- `npm start` — start with node

**Frontend**
- `npm run dev` — Vite dev server
- `npm run build` — production build
- `npm run preview` — preview the build
- `npm run lint` — run ESLint

## Notes

- `backend/.env` is gitignored — never commit real credentials. Use
  `backend/.env.example` as the template.
- `backend/data/store.json` (local JSON store) is gitignored.
