# 🎙️ Speech2Spec

> Turn stakeholder conversations into clear, structured software requirements.

Speech2Spec helps teams make sense of the conversations behind a product. Upload a recording or document to transcribe content, surface useful insights, and ask questions about the source material—all from one web application.

<p align="center">
  <strong>React + Vite</strong> · <strong>Flask</strong> · <strong>Deepgram Nova-2</strong> · <strong>Groq / Llama 3.1</strong>
</p>

---

## ✨ What you can do

- **Process audio and documents** — upload MP3, WAV, TXT, DOCX, or PDF files.
- **Transcribe audio** — use Deepgram Nova-2 with automatic language detection.
- **Work across languages** — detect the source language, translate transcripts to English for analysis, and ask questions in your preferred language.
- **Explore key insights** — extract concise notes about requirements, decisions, action items, deadlines, stakeholders, technologies, open questions, and next steps.
- **Ask questions about a document** — chat with an uploaded transcript using context selected from relevant passages.
- **Organize your work** — create sessions, revisit documents and chat history, and export Q&A.
- **Choose a database** — use SQLite for a simple local setup or PostgreSQL by configuring `DATABASE_URL`.

## 🧭 How it works

```text
Audio / document upload
          │
          ├── Audio ──> Deepgram Nova-2 transcription + language detection
          └── Text/document ──> Extract readable text
                                  │
                                  v
                   Language detection / translation
                                  │
                                  v
              Context selection + Groq (Llama 3.1)
                                  │
                 ┌────────────────┴────────────────┐
                 v                                 v
          Insights and transcript            Chat answers
                 │                                 │
                 └────────── SQLite / PostgreSQL ──┘
```

The retrieval step is lightweight: the backend ranks transcript sentences by keyword overlap to select context for Q&A.

## 🧰 Technology

| Area | Technologies |
| --- | --- |
| Frontend | React 19, Vite |
| Backend | Python, Flask, Flask-CORS |
| Transcription | Deepgram Nova-2 |
| Language processing and chat | Groq API, Llama 3.1 8B Instant |
| Persistence | SQLite by default; PostgreSQL when `DATABASE_URL` is set |

## 📁 Repository layout

```text
.
├── inputs/                         # Example audio and text inputs
├── README.md
└── speech2spec-main/
    ├── backend/
    │   ├── app.py                  # Flask API and application startup
    │   ├── audio_RAG.py            # Deepgram transcription client
    │   ├── document_processor.py   # Document text extraction
    │   ├── rag_engine.py           # Retrieval helpers
    │   └── requirements.txt
    └── project/                    # React + Vite frontend
        ├── package.json
        └── src/
```

## 🚀 Run locally

### Prerequisites

- Python 3 and pip
- Node.js and npm
- A [Deepgram API key](https://console.deepgram.com/) for audio transcription
- A [Groq API key](https://console.groq.com/keys) for language processing and chat

### 1. Install and start the backend

From the repository root:

```bash
python -m venv .venv
source .venv/bin/activate            # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r speech2spec-main/backend/requirements.txt
```

Set the API keys in the same terminal before starting the server:

```bash
export DEEPGRAM_API_KEY="your-deepgram-api-key"
export GROQ_API_KEY="your-groq-api-key"
# Optional: omit this to use the local SQLite database.
# export DATABASE_URL="postgresql://user:password@host:5432/database"
```

On Windows PowerShell, set variables with `$env:DEEPGRAM_API_KEY="..."` and `$env:GROQ_API_KEY="..."` instead. `DATABASE_URL` is optional; without it, the backend creates/uses `speech2spec.db` in its working directory.

Start Flask:

```bash
cd speech2spec-main/backend
python app.py
```

The API listens on `http://localhost:5000`.

> The backend reads credentials from process environment variables. A `.env` file is not automatically loaded by `app.py`.

### 2. Install and start the frontend

Open a second terminal at the repository root:

```bash
cd speech2spec-main/project
npm install
```

Create `speech2spec-main/project/.env.local` with the local backend URL:

```env
VITE_API_URL=http://localhost:5000
```

Then start the Vite development server:

```bash
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`). Keep the backend running in the first terminal.

## 🔐 Configuration

| Variable | Required? | Purpose |
| --- | --- | --- |
| `DEEPGRAM_API_KEY` | Yes for backend startup/audio transcription | Authenticates Deepgram transcription requests. |
| `GROQ_API_KEY` | Yes for backend startup/LLM features | Authenticates Groq chat-completion requests. |
| `DATABASE_URL` | No | PostgreSQL connection string. If unset, SQLite is used. |
| `VITE_API_URL` | Yes for the frontend to reach the backend | Backend base URL, for example `http://localhost:5000`. Set in the frontend's `.env.local`. |

Never commit API keys, database passwords, or other credentials. Use your deployment platform's secret/environment-variable settings for hosted environments.

## 🔌 API overview

The Flask API includes routes for health status (`GET /`), account signup/login, file upload, document and session management, transcript updates, insights, transcript Q&A, chat history, and Q&A export. The frontend is configured to call the backend URL supplied through `VITE_API_URL`.

## 🧩 Troubleshooting

- **Backend reports a missing API key:** set `DEEPGRAM_API_KEY` and `GROQ_API_KEY` in the terminal that starts Flask.
- **Frontend cannot reach the API:** confirm Flask is listening on port 5000 and that `VITE_API_URL` points to it; restart Vite after changing `.env.local`.
- **Upload is rejected:** the backend currently allows MP3, WAV, TXT, DOCX, and PDF files.
- **Database connection fails:** remove `DATABASE_URL` to use local SQLite, or verify your PostgreSQL URL and network access.

## 🤝 Contributing

Issues and pull requests are welcome. When reporting a problem, include the steps to reproduce it and relevant error messages, but do not include API keys or private data.

## 👥 Team & Contributors
- Suyoga Gaikwad
- Kshitij Bhalsane
- Tejaswini Chaudhari
- Sunidhi Kondekar


If Speech2Spec is useful to you, consider starring the repository ⭐
