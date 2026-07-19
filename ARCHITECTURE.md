# ARCHITECTURE.md — ScamShield

## Overview

ScamShield is an AI-powered public safety tool that analyzes call transcripts, SMS, and chat messages for digital arrest scams, UPI fraud, and phishing patterns. Users paste text; the system returns a risk score, scam type, red flags, and recommended action.

---

## Repo Structure

```
ET-AI-Hackathon/              # Monorepo root
├── frontend/                 # Next.js App Router (deployed to Vercel)
│   ├── app/
│   │   ├── page.tsx          # Landing / hero
│   │   ├── analyze/page.tsx  # Core tool
│   │   ├── about/page.tsx    # Impact stats
│   │   └── style-guide/page.tsx
│   ├── components/
│   │   ├── ui/               # Design system primitives
│   │   ├── results/          # RiskScorePanel (hero interaction)
│   │   ├── layout/           # Navbar
│   │   └── providers/        # LenisProvider
│   ├── lib/utils.ts           # cn(), getRiskColor, getRiskLabel
│   ├── tailwind.config.ts    # Full design tokens
│   └── app/globals.css       # CSS variables, glass utilities
│
├── backend/                  # FastAPI (deployed to Render/Railway)
│   ├── main.py               # App + CORS
│   ├── routers/analyze.py    # POST /analyze
│   └── requirements.txt
│
├── ARCHITECTURE.md
├── DESIGN_SYSTEM.md
└── README.md
```

**Why monorepo:** Single git history, no cross-repo dependency management, Vercel/Render both support subdirectory deploys via root dir override. Ideal for a 10-day sprint.

---

## Data Flow

```
User pastes transcript
    ↓
frontend /analyze page  →  POST /analyze (FastAPI)
                               ↓
                        Classifier (heuristic mock → LLM in Phase 2)
                               ↓
                        AnalyzeResponse JSON
    ↓
RiskScorePanel renders animated risk report
```

---

## API Contract

### `POST /analyze`

**Request:**
```json
{
  "transcript": "string",
  "language": "en" | "hi" | "hinglish"
}
```

**Response:**
```json
{
  "risk_score": 87,
  "risk_level": "high",
  "scam_type": "Digital Arrest Scam",
  "scam_subtype": "Fake CBI / Police Impersonation",
  "confidence": 0.91,
  "red_flags": [
    { "flag": "Authority impersonation", "excerpt": "...", "severity": "high" },
    { "flag": "Demand for immediate payment via UPI", "excerpt": "...", "severity": "critical" }
  ],
  "recommended_action": "Do NOT comply. Disconnect immediately...",
  "processing_time_ms": 340
}
```

---

## Phase 2: LLM Integration

Replace `classify_transcript()` in `backend/routers/analyze.py` with:

```python
import openai  # or google.generativeai

def classify_transcript_llm(transcript: str, language: str) -> AnalyzeResponse:
    system_prompt = """You are ScamShield, an expert in Indian cybercrime patterns.
    Analyze the transcript for: digital arrest scams, UPI fraud, phishing.
    Return JSON matching the AnalyzeResponse schema exactly."""
    
    response = openai.chat.completions.create(
        model="gpt-4o",
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": transcript},
        ]
    )
    return AnalyzeResponse.model_validate_json(response.choices[0].message.content)
```

---

## Deployment

| Service | Platform | Config |
|---------|----------|--------|
| `frontend/` | Vercel | Root dir: `frontend`, build: `npm run build` |
| `backend/` | Render | Root dir: `backend`, start: `uvicorn main:app --host 0.0.0.0 --port $PORT` |

Set `NEXT_PUBLIC_API_URL` in Vercel env vars to point to the Render backend URL.

---

## Local Dev

**Terminal 1 (backend):**
```bash
cd backend && venv/bin/uvicorn main:app --reload --port 8000
```

**Terminal 2 (frontend):**
```bash
cd frontend && npm run dev
```

Visit `http://localhost:3000` for the app, `http://localhost:8000/docs` for API docs.
