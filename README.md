# ScamShield

> AI-powered scam detection for India's digital public safety.

Paste any suspicious call transcript, SMS, or chat message. ScamShield's AI identifies digital arrest scams, UPI fraud, and phishing attacks in seconds — with a risk score, red flags, and recommended action.

---

## Local Development

**Prerequisites:** Node.js 18+, Python 3.11+

### Frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:3000
```

### Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
# → http://localhost:8000/docs
```

---

## Routes

| Route | Description |
|-------|-------------|
| `/` | Landing page — hero, scam types, how it works |
| `/analyze` | Core tool — paste transcript, get risk report |
| `/about` | Impact stats and data sources |
| `/style-guide` | Design system preview (internal) |

---

## Stack

| Layer | Tech |
|-------|------|
| Frontend | Next.js 14 (App Router) + TypeScript + Tailwind + Framer Motion |
| UI | Custom design system (not default shadcn) |
| Smooth scroll | Lenis |
| Backend | FastAPI + Pydantic |
| AI (Phase 2) | GPT-4o / Gemini Pro via API |
| Deploy | Vercel (frontend) + Render (backend) |

---

## Reporting Real Scams

- **National Cyber Crime Portal:** https://cybercrime.gov.in
- **Helpline:** 1930
