# 🎙️ Speech2Spec 

> Transform stakeholder conversations into structured software requirements using AI-powered Speech Recognition, RAG, and LLMs.

Speech2Spec automates the requirement gathering process by converting audio recordings, meetings, and text documents into organized software engineering artifacts like user stories, functional requirements, and use cases.

---

# Features

- 🎤 Audio & document upload (`MP3`, `WAV`, `TXT`, `DOCX`)
- 🧠 AI-powered requirement generation
- 🌍 Multilingual transcription & translation
- 🔍 Lightweight RAG-based retrieval
- 💬 Interactive AI chatbot for transcript Q&A
- ⚡ Fast asynchronous processing
- ☁️ GPU-free cloud deployment

---

# 🏗️ Architecture

```text
Frontend (React)
        ↓
Flask REST API
        ↓
RAG + LLM Processing
        ↓
PostgreSQL / SQLite
```

---

#  Workflow

```text
Audio/Text Input
        ↓
Deepgram Transcription
        ↓
Language Detection & Translation
        ↓
Keyword-Based RAG Retrieval
        ↓
Groq + LLaMA 3.1 Processing
        ↓
Structured Requirement Generation
```

---

# 🛠️ Tech Stack

## Frontend
- React.js
- Tailwind CSS

## Backend
- Python Flask
- REST APIs

## AI & NLP
- Deepgram Nova-2
- Groq API
- LLaMA 3.1
- Lightweight RAG

## Database
- PostgreSQL
- SQLite

---

# ⚙️ Installation

## Clone Repository

```bash
git clone https://github.com/yourusername/Speech2Spec-v2.git
cd Speech2Spec-v2
```

## Backend Setup

```bash
python -m venv venv
venv\\Scripts\\activate
pip install -r requirements.txt
```

Create `.env` file:

```env
DEEPGRAM_API_KEY=your_key
GROQ_API_KEY=your_key
DATABASE_URL=your_db_url
```

Run backend:

```bash
python app.py
```

---

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

---


# 🚀 Key Highlights

✅ AI-Driven Requirement Engineering  
✅ Multilingual Support  
✅ Fast & Lightweight RAG Pipeline  
✅ Real-Time AI Chatbot  
✅ Cloud Deployable Without GPU  




If you found this project useful:

⭐ Star the repository  
🍴 Fork the project  
📢 Share with others  

---
