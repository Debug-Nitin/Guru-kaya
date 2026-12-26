# Guru Kaya

Monorepo with a Vite + React + TypeScript frontend and an Express (ESM) backend deployed separately on Vercel.

## Structure

```text
guru-kaya/
├── frontend/   # Vite + React + TypeScript UI
└── backend/    # Express API (Sarvam AI proxy & future auth/DB routes)
```

## Local Development

### 1. Backend
```bash
cd backend
cp .env.example .env   # Add your SARVAM_API_KEY
npm install
npm run dev            # Runs on http://localhost:3001
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev            # Runs on http://localhost:5173 (proxies /api -> localhost:3001)
```

## Deploying on Vercel (2 Projects, 1 Repo)

1. **Backend project**
   - **Root Directory:** `backend`
   - **Environment Variables:** `SARVAM_API_KEY`, `FRONTEND_URL` (your deployed frontend URL, comma-separated if multiple)
2. **Frontend project**
   - **Root Directory:** `frontend` (Vite preset)
   - **Environment Variables:** `VITE_API_URL` (your deployed backend URL, without a trailing slash)
