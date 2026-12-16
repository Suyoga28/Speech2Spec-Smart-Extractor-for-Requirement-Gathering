# app.py — Speech2Spec Backend (ChromaDB-free, Groq-only)
#
# Architecture:
#   SQLite   → users, sessions, documents, chat_history
#   Deepgram → audio transcription
#   Groq     → insights, Q&A, translation (no vector DB needed)
#
# Environment variables (set in Render dashboard):
#   DEEPGRAM_API_KEY
#   GROQ_API_KEY

from flask import Flask, request, jsonify, make_response
from flask_cors import CORS
import sqlite3, os, uuid, threading
from datetime import datetime
from werkzeug.utils import secure_filename
from groq import Groq
from audio_RAG import CompleteAudioRAG

# ── Config ─────────────────────────────────────────────────────────────────────
DEEPGRAM_API_KEY   = os.environ.get("DEEPGRAM_API_KEY", "")
GROQ_API_KEY       = os.environ.get("GROQ_API_KEY", "")
GROQ_MODEL         = "llama-3.3-70b-versatile"
ALLOWED_EXTENSIONS = {"mp3", "wav", "txt", "docx"}
UPLOAD_FOLDER      = "user_uploads"
DB_PATH            = "speech2spec.db"

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

app = Flask(__name__)
CORS(app, origins=["https://speech2spec.vercel.app", "http://localhost:5173"], supports_credentials=True)

groq_client = Groq(api_key=GROQ_API_KEY)

_transcriber = None
def get_transcriber():
    global _transcriber
    if _transcriber is None:
        _transcriber = CompleteAudioRAG(deepgram_api_key=DEEPGRAM_API_KEY)
    return _transcriber


# ── SQLite ─────────────────────────────────────────────────────────────────────
def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_conn()
    c = conn.cursor()
    c.execute("""CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL
    )""")
    c.execute("""CREATE TABLE IF NOT EXISTS chat_sessions (
        id TEXT PRIMARY KEY, user_email TEXT NOT NULL,
        session_name TEXT NOT NULL, created_at TEXT NOT NULL
    )""")
    c.execute("""CREATE TABLE IF NOT EXISTS documents (
        id TEXT PRIMARY KEY, session_id TEXT, user_email TEXT NOT NULL,
        filename TEXT, transcript TEXT, translated_transcript TEXT,
        detected_language TEXT DEFAULT 'en', upload_time TEXT, insights TEXT
    )""")
    c.execute("""CREATE TABLE IF NOT EXISTS chat_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT, document_id TEXT NOT NULL,
        question TEXT NOT NULL, answer TEXT NOT NULL, timestamp TEXT NOT NULL
    )""")
    for m in [
        "ALTER TABLE documents ADD COLUMN insights TEXT",
        "ALTER TABLE documents ADD COLUMN upload_time TEXT",
        "ALTER TABLE documents ADD COLUMN session_id TEXT",
        "ALTER TABLE documents ADD COLUMN translated_transcript TEXT",
        "ALTER TABLE documents ADD COLUMN detected_language TEXT DEFAULT 'en'",
    ]:
        try:
            c.execute(m)
        except sqlite3.OperationalError:
            pass
    conn.commit()
    conn.close()
    print("SQLite DB ready.")

init_db()

def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS

def strip_extension(filename):
    return filename.rsplit(".", 1)[0] if "." in filename else filename


# ── Groq helpers ───────────────────────────────────────────────────────────────
def groq_chat(prompt, system="You are a helpful assistant.", max_tokens=1024):
    response = groq_client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[
            {"role": "system", "content": system},
            {"role": "user",   "content": prompt},
        ],
        temperature=0,
        max_tokens=max_tokens,
    )
    return response.choices[0].message.content.strip()

def translate_to_english(text, source_language):
    if source_language.lower() in ("en", "english"):
        return text
    prompt = f"""Translate the following text to English.
Return ONLY the translated text — no explanations, no notes, no preamble.

TEXT TO TRANSLATE:
{text[:6000]}

ENGLISH TRANSLATION:"""
    try:
        return groq_chat(prompt, system="You are a professional translator.", max_tokens=2048)
    except Exception as e:
        print(f"Translation error: {e}")
        return text

def answer_question(question, full_transcript):
    question_words = set(question.lower().split())
    sentences      = [s.strip() for s in full_transcript.replace("\n", " ").split(". ") if s.strip()]
    scored = []
    for s in sentences:
        score = sum(1 for w in question_words if w in s.lower() and len(w) > 3)
        scored.append((score, s))
    scored.sort(key=lambda x: -x[0])
    top_sentences = [s for _, s in scored[:6]]
    context = ". ".join(top_sentences) if top_sentences else full_transcript[:3000]

    prompt = f"""Answer the question using ONLY the document context below.

Rules:
1. Answer in clear, grammatically correct English.
2. Be concise — 2 to 4 sentences unless a list is genuinely needed.
3. Do NOT start with filler like "Sure", "Based on the context", "Certainly".
4. Do NOT repeat the question.
5. If the answer is not in the context, say: "This information is not mentioned in the document."

DOCUMENT CONTEXT:
{context}

QUESTION: {question}

ANSWER:"""
    try:
        response = groq_chat(prompt, system="You are a precise document assistant.")
        for prefix in ("ANSWER:", "Answer:", "answer:"):
            if response.startswith(prefix):
                response = response[len(prefix):].strip()
        return response
    except Exception as e:
        return f"Error generating answer: {str(e)}"

def generate_insights(transcript):
    prompt = f"""You are a business analyst. Read the transcript and extract a structured summary as bullet points.

Cover these categories if present (skip if not mentioned):
- Main Topic / Purpose
- Key Requirements or Features
- Decisions Made
- Action Items (who does what)
- Deadlines or Timelines
- Stakeholders / People (name + role if given)
- Technical Details or Technologies
- Open Questions or Blockers
- Next Steps

Format rules:
- Every bullet starts with •
- Format: • [Category]: [concise detail — max 20 words]
- No text before or after the bullet list.

TRANSCRIPT:
{transcript[:4000]}

BULLET POINTS:"""
    try:
        response = groq_chat(prompt, system="You are a business analyst.", max_tokens=1024)
        lines = []
        for line in response.split("\n"):
            line = line.strip()
            if not line:
                continue
            if line.startswith(("-", "*", "–")):
                line = "• " + line[1:].strip()
            elif line[0].isdigit() and len(line) > 2 and line[1] in (".", ")"):
                line = "• " + line[2:].strip()
            elif not line.startswith("•"):
                line = "• " + line
            lines.append(line)
        return "\n".join(lines) if lines else "• No insights could be extracted."
    except Exception as e:
        return f"• Error generating insights: {str(e)}"


# ── Health ─────────────────────────────────────────────────────────────────────
@app.route("/", methods=["GET"])
def home():
    return jsonify({"status": "ok", "service": "Speech2Spec API", "version": "3.0"}), 200

@app.after_request
def add_headers(response):
    response.headers["ngrok-skip-browser-warning"] = "true"
    return response


# ── Auth ───────────────────────────────────────────────────────────────────────
@app.route("/signup", methods=["POST"])
def signup():
    data     = request.get_json(silent=True) or {}
    name     = (data.get("name")     or "").strip()
    email    = (data.get("email")    or "").strip()
    password = (data.get("password") or "").strip()
    if not all([name, email, password]):
        return jsonify({"error": "name, email, and password are all required"}), 400
    conn = get_conn()
    try:
        conn.execute("INSERT INTO users (name, email, password) VALUES (?, ?, ?)", (name, email, password))
        conn.commit()
        return jsonify({"message": "Signup successful"}), 201
    except sqlite3.IntegrityError:
        return jsonify({"error": "An account with that email already exists"}), 409
    finally:
        conn.close()

@app.route("/login", methods=["POST"])
def login():
    data     = request.get_json(silent=True) or {}
    email    = (data.get("email")    or "").strip()
    password = (data.get("password") or "").strip()
    if not email or not password:
        return jsonify({"error": "email and password are required"}), 400
    conn = get_conn()
    user = conn.execute(
        "SELECT name, email FROM users WHERE LOWER(email)=LOWER(?) AND password=?",
        (email, password),
    ).fetchone()
    if not user:
        conn.close()
        return jsonify({"error": "Invalid email or password"}), 401
    stored_email = user["email"]
    session = conn.execute(
        "SELECT id FROM chat_sessions WHERE user_email=? ORDER BY created_at DESC LIMIT 1",
        (stored_email,),
    ).fetchone()
    conn.close()
    return jsonify({
        "message": "Login successful", "name": user["name"], "email": stored_email,
        "default_session_id": session["id"] if session else None,
    }), 200


# ── Upload ─────────────────────────────────────────────────────────────────────
@app.route("/upload", methods=["POST"])
def upload_file():
    user_email = (request.form.get("email")      or "").strip()
    session_id = (request.form.get("session_id") or "").strip() or None

    if not user_email:
        return jsonify({"error": "email is required"}), 400

    conn     = get_conn()
    user_row = conn.execute(
        "SELECT email FROM users WHERE LOWER(email)=LOWER(?)", (user_email,)
    ).fetchone()
    conn.close()

    if not user_row:
        return jsonify({"error": "User not found. Please log in again."}), 401

    stored_email = user_row["email"]

    if "file" not in request.files:
        return jsonify({"error": "No file in request"}), 400
    file = request.files["file"]
    if not file or file.filename == "":
        return jsonify({"error": "No file selected"}), 400
    if not allowed_file(file.filename):
        return jsonify({"error": f"Unsupported type. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"}), 400

    filename   = secure_filename(file.filename)
    ext        = filename.rsplit(".", 1)[1].lower()
    unique_id  = str(uuid.uuid4())
    saved_path = os.path.join(UPLOAD_FOLDER, f"{unique_id}_{filename}")
    file.save(saved_path)

    try:
        detected_language     = "en"
        translated_transcript = None

        if ext == "txt":
            with open(saved_path, "r", encoding="utf-8", errors="replace") as f:
                original_transcript = f.read()
        elif ext == "docx":
            try:
                import docx
                doc = docx.Document(saved_path)
                original_transcript = "\n".join(p.text for p in doc.paragraphs if p.text.strip())
            except ImportError:
                return jsonify({"error": "python-docx not installed"}), 500
        else:
            result              = get_transcriber().transcribe_audio(saved_path)
            original_transcript = result["transcript"]
            detected_language   = result.get("detected_language", "en")

        if not original_transcript or not original_transcript.strip():
            return jsonify({"error": "No text could be extracted from the file."}), 422

        if detected_language.lower() not in ("en", "english"):
            translated_transcript = translate_to_english(original_transcript, detected_language)
            english_transcript    = translated_transcript
        else:
            english_transcript = original_transcript

        # Create session
        conn = get_conn()
        if session_id:
            session_row = conn.execute(
                "SELECT id, session_name FROM chat_sessions WHERE id=? AND LOWER(user_email)=LOWER(?)",
                (session_id, stored_email),
            ).fetchone()
            if not session_row:
                session_id   = str(uuid.uuid4())
                session_name = strip_extension(filename)
                conn.execute(
                    "INSERT INTO chat_sessions (id, user_email, session_name, created_at) VALUES (?, ?, ?, ?)",
                    (session_id, stored_email, session_name, datetime.now().isoformat()),
                )
            else:
                session_name = session_row["session_name"]
        else:
            session_id   = str(uuid.uuid4())
            session_name = strip_extension(filename)
            conn.execute(
                "INSERT INTO chat_sessions (id, user_email, session_name, created_at) VALUES (?, ?, ?, ?)",
                (session_id, stored_email, session_name, datetime.now().isoformat()),
            )

        placeholder = "• Generating insights…"
        conn.execute(
            """INSERT INTO documents
               (id, session_id, user_email, filename, transcript,
                translated_transcript, detected_language, upload_time, insights)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (unique_id, session_id, stored_email, filename, original_transcript,
             translated_transcript, detected_language, datetime.now().isoformat(), placeholder),
        )
        conn.commit()
        conn.close()

        # Generate insights in background
        def gen_insights():
            try:
                result = generate_insights(english_transcript)
                c = get_conn()
                c.execute("UPDATE documents SET insights=? WHERE id=?", (result, unique_id))
                c.commit()
                c.close()
                print(f"Insights saved for {unique_id}")
            except Exception as e:
                print(f"Insights error: {e}")

        threading.Thread(target=gen_insights, daemon=True).start()

        return jsonify({
            "message":               "File processed successfully",
            "document_id":           unique_id,
            "session_id":            session_id,
            "session_name":          session_name,
            "filename":              filename,
            "transcript":            original_transcript,
            "translated_transcript": translated_transcript,
            "detected_language":     detected_language,
            "insights":              placeholder,
        }), 200

    except Exception as e:
        if os.path.exists(saved_path):
            os.remove(saved_path)
        return jsonify({"error": str(e)}), 500


# ── Documents ──────────────────────────────────────────────────────────────────
@app.route("/documents", methods=["POST"])
def get_user_documents():
    data       = request.get_json(silent=True) or {}
    user_email = (data.get("email") or "").strip()
    if not user_email:
        return jsonify({"error": "email is required"}), 400

    conn     = get_conn()
    sessions = conn.execute(
        "SELECT id, session_name, created_at FROM chat_sessions "
        "WHERE LOWER(user_email)=LOWER(?) ORDER BY created_at DESC",
        (user_email,),
    ).fetchall()

    result = []
    for s in sessions:
        docs = conn.execute(
            "SELECT id, filename FROM documents WHERE session_id=? ORDER BY upload_time ASC",
            (s["id"],),
        ).fetchall()
        result.append({
            "session_id":   s["id"],
            "session_name": s["session_name"],
            "created_at":   s["created_at"],
            "documents":    [{"id": d["id"], "filename": d["filename"]} for d in docs],
        })

    orphans = conn.execute(
        "SELECT id, filename, upload_time FROM documents "
        "WHERE (session_id IS NULL OR session_id='') AND LOWER(user_email)=LOWER(?) "
        "ORDER BY upload_time DESC",
        (user_email,),
    ).fetchall()
    for d in orphans:
        result.append({
            "session_id":   d["id"],
            "session_name": strip_extension(d["filename"] or "Untitled"),
            "created_at":   d["upload_time"] or "",
            "documents":    [{"id": d["id"], "filename": d["filename"]}],
        })
    conn.close()
    return jsonify(result), 200


@app.route("/document_transcript", methods=["POST"])
def get_document_transcript():
    data       = request.get_json(silent=True) or {}
    user_email = (data.get("email")       or "").strip()
    doc_id     = (data.get("document_id") or "").strip()
    if not user_email or not doc_id:
        return jsonify({"error": "email and document_id are required"}), 400

    conn = get_conn()
    row  = conn.execute(
        "SELECT filename, transcript, translated_transcript, detected_language, insights "
        "FROM documents WHERE id=? AND LOWER(user_email)=LOWER(?)",
        (doc_id, user_email),
    ).fetchone()
    conn.close()

    if not row:
        return jsonify({"error": "Document not found"}), 404

    return jsonify({
        "filename":              row["filename"],
        "transcript":            row["transcript"],
        "translated_transcript": row["translated_transcript"] or "",
        "detected_language":     row["detected_language"] or "en",
        "insights":              row["insights"] or "",
    }), 200


@app.route("/session_documents", methods=["POST"])
def get_session_documents():
    data       = request.get_json(silent=True) or {}
    user_email = (data.get("email")      or "").strip()
    session_id = (data.get("session_id") or "").strip()
    if not user_email or not session_id:
        return jsonify({"error": "email and session_id are required"}), 400

    conn        = get_conn()
    session_row = conn.execute(
        "SELECT id FROM chat_sessions WHERE id=? AND LOWER(user_email)=LOWER(?)",
        (session_id, user_email),
    ).fetchone()

    if session_row:
        rows = conn.execute(
            "SELECT id, filename, transcript, translated_transcript, detected_language, insights "
            "FROM documents WHERE session_id=? ORDER BY upload_time ASC",
            (session_id,),
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT id, filename, transcript, translated_transcript, detected_language, insights "
            "FROM documents WHERE id=? AND LOWER(user_email)=LOWER(?)",
            (session_id, user_email),
        ).fetchall()
    conn.close()

    return jsonify([{
        "document_id":           r["id"],
        "filename":              r["filename"],
        "transcript":            r["transcript"]            or "",
        "translated_transcript": r["translated_transcript"] or "",
        "detected_language":     r["detected_language"]     or "en",
        "insights":              r["insights"]              or "",
    } for r in rows]), 200


@app.route("/update_transcript", methods=["POST"])
def update_transcript():
    data       = request.get_json(silent=True) or {}
    user_email = (data.get("email")       or "").strip()
    doc_id     = (data.get("document_id") or "").strip()
    transcript = (data.get("transcript")  or "").strip()
    if not user_email or not doc_id or not transcript:
        return jsonify({"error": "email, document_id, and transcript are all required"}), 400

    conn = get_conn()
    row  = conn.execute(
        "SELECT id, filename, detected_language FROM documents WHERE id=? AND LOWER(user_email)=LOWER(?)",
        (doc_id, user_email),
    ).fetchone()
    if not row:
        conn.close()
        return jsonify({"error": "Document not found or access denied"}), 404

    try:
        detected_language     = row["detected_language"] or "en"
        translated_transcript = None
        if detected_language.lower() not in ("en", "english"):
            translated_transcript = translate_to_english(transcript, detected_language)
            english_transcript    = translated_transcript
        else:
            english_transcript = transcript

        new_insights = generate_insights(english_transcript)
        conn.execute(
            "UPDATE documents SET transcript=?, translated_transcript=?, insights=? WHERE id=?",
            (transcript, translated_transcript, new_insights, doc_id),
        )
        conn.commit()
        conn.close()
        return jsonify({"insights": new_insights, "translated_transcript": translated_transcript or ""}), 200
    except Exception as e:
        conn.close()
        return jsonify({"error": str(e)}), 500


# ── Chat / Q&A ─────────────────────────────────────────────────────────────────
@app.route("/ask", methods=["POST"])
def ask_question_route():
    data       = request.get_json(silent=True) or {}
    user_email = (data.get("email")       or "").strip()
    doc_id     = (data.get("document_id") or "").strip()
    question   = (data.get("question")    or "").strip()
    if not user_email or not doc_id or not question:
        return jsonify({"error": "email, document_id, and question are all required"}), 400

    conn = get_conn()
    row  = conn.execute(
        "SELECT transcript, translated_transcript FROM documents WHERE id=? AND LOWER(user_email)=LOWER(?)",
        (doc_id, user_email),
    ).fetchone()
    if not row:
        conn.close()
        return jsonify({"error": "Document not found or access denied"}), 404

    try:
        qa_transcript = row["translated_transcript"] or row["transcript"]
        answer        = answer_question(question, qa_transcript)
        conn.execute(
            "INSERT INTO chat_history (document_id, question, answer, timestamp) VALUES (?, ?, ?, ?)",
            (doc_id, question, answer, datetime.now().isoformat()),
        )
        conn.commit()
        conn.close()
        return jsonify({"answer": answer}), 200
    except Exception as e:
        conn.close()
        return jsonify({"error": str(e)}), 500


@app.route("/chat_history", methods=["POST"])
def get_chat_history():
    data   = request.get_json(silent=True) or {}
    doc_id = (data.get("document_id") or "").strip()
    if not doc_id:
        return jsonify({"error": "document_id is required"}), 400
    conn = get_conn()
    rows = conn.execute(
        "SELECT question, answer, timestamp FROM chat_history WHERE document_id=? ORDER BY timestamp",
        (doc_id,),
    ).fetchall()
    conn.close()
    return jsonify([{"question": r["question"], "answer": r["answer"], "timestamp": r["timestamp"]} for r in rows]), 200


@app.route("/session_chat_history", methods=["POST"])
def get_session_chat_history():
    data       = request.get_json(silent=True) or {}
    user_email = (data.get("email")      or "").strip()
    session_id = (data.get("session_id") or "").strip()
    if not user_email or not session_id:
        return jsonify({"error": "email and session_id are required"}), 400

    conn        = get_conn()
    session_row = conn.execute(
        "SELECT id FROM chat_sessions WHERE id=? AND LOWER(user_email)=LOWER(?)",
        (session_id, user_email),
    ).fetchone()

    if session_row:
        doc_rows = conn.execute("SELECT id FROM documents WHERE session_id=?", (session_id,)).fetchall()
        doc_ids  = [r["id"] for r in doc_rows]
    else:
        doc_ids = [session_id]

    if not doc_ids:
        conn.close()
        return jsonify([]), 200

    placeholders = ",".join("?" * len(doc_ids))
    rows = conn.execute(
        f"SELECT document_id, question, answer, timestamp FROM chat_history "
        f"WHERE document_id IN ({placeholders}) ORDER BY timestamp",
        doc_ids,
    ).fetchall()
    conn.close()
    return jsonify([{
        "document_id": r["document_id"], "question": r["question"],
        "answer": r["answer"], "timestamp": r["timestamp"],
    } for r in rows]), 200


@app.route("/clear", methods=["POST"])
def clear_chat_history():
    data   = request.get_json(silent=True) or {}
    doc_id = (data.get("document_id") or "").strip()
    if not doc_id:
        return jsonify({"error": "document_id is required"}), 400
    conn = get_conn()
    conn.execute("DELETE FROM chat_history WHERE document_id=?", (doc_id,))
    conn.commit()
    conn.close()
    return jsonify({"message": "Chat history cleared"}), 200



@app.route("/insights_status", methods=["POST"])
def insights_status():
    data   = request.get_json(silent=True) or {}
    doc_id = (data.get("document_id") or "").strip()
    if not doc_id:
        return jsonify({"error": "document_id required"}), 400
    conn = get_conn()
    row  = conn.execute("SELECT insights FROM documents WHERE id=?", (doc_id,)).fetchone()
    conn.close()
    if not row:
        return jsonify({"ready": False, "insights": ""}), 404
    ready = bool(row["insights"] and "Generating insights" not in row["insights"])
    return jsonify({"ready": ready, "insights": row["insights"] or ""}), 200

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
