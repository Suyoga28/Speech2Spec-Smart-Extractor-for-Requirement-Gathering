# app.py — Speech2Spec Backend v5 (PostgreSQL + SQLite fallback)
from flask import Flask, request, jsonify
from flask_cors import CORS
import os, uuid, threading, time
from datetime import datetime
from werkzeug.utils import secure_filename
from groq import Groq
from audio_RAG import CompleteAudioRAG

DATABASE_URL       = os.environ.get("DATABASE_URL", "")
USE_POSTGRES       = bool(DATABASE_URL)
DEEPGRAM_API_KEY   = os.environ.get("DEEPGRAM_API_KEY", "")
GROQ_API_KEY       = os.environ.get("GROQ_API_KEY", "")
GROQ_MODEL         = "llama-3.1-8b-instant"
ALLOWED_EXTENSIONS = {"mp3", "wav", "txt", "docx", "pdf"}
UPLOAD_FOLDER      = "user_uploads"
DB_PATH            = "speech2spec.db"

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

app = Flask(__name__)
CORS(app, origins=["https://speech2spec.vercel.app", "http://localhost:5173", "http://localhost:5174"], supports_credentials=True)

groq_client = Groq(api_key=GROQ_API_KEY)

_transcriber = None
def get_transcriber():
    global _transcriber
    if _transcriber is None:
        _transcriber = CompleteAudioRAG(deepgram_api_key=DEEPGRAM_API_KEY)
    return _transcriber

# ── DB connection ──────────────────────────────────────────────────────────────
def get_conn():
    if USE_POSTGRES:
        import psycopg2, psycopg2.extras
        conn = psycopg2.connect(DATABASE_URL, cursor_factory=psycopg2.extras.RealDictCursor)
        return conn
    import sqlite3
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

def qmark(sql):
    """Convert ? placeholders to %s for PostgreSQL."""
    return sql.replace("?", "%s") if USE_POSTGRES else sql

def ex(conn, sql, params=()):
    """Execute query on either DB."""
    cur = conn.cursor()
    cur.execute(qmark(sql), params)
    return cur

def fetchone(conn, sql, params=()):
    cur = ex(conn, sql, params)
    row = cur.fetchone()
    return dict(row) if row else None

def fetchall(conn, sql, params=()):
    cur = ex(conn, sql, params)
    rows = cur.fetchall()
    return [dict(r) for r in rows]

def init_db():
    conn = get_conn()
    try:
        if USE_POSTGRES:
            ex(conn, """CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL)""")
            ex(conn, """CREATE TABLE IF NOT EXISTS chat_sessions (
                id TEXT PRIMARY KEY, user_email TEXT NOT NULL,
                session_name TEXT NOT NULL, created_at TEXT NOT NULL)""")
            ex(conn, """CREATE TABLE IF NOT EXISTS documents (
                id TEXT PRIMARY KEY, session_id TEXT, user_email TEXT NOT NULL,
                filename TEXT, transcript TEXT, translated_transcript TEXT,
                detected_language TEXT DEFAULT 'en', upload_time TEXT, insights TEXT)""")
            ex(conn, """CREATE TABLE IF NOT EXISTS chat_history (
                id SERIAL PRIMARY KEY, document_id TEXT NOT NULL,
                question TEXT NOT NULL, answer TEXT NOT NULL, timestamp TEXT NOT NULL)""")
            for col, defn in [("insights","TEXT"),("upload_time","TEXT"),
                               ("session_id","TEXT"),("translated_transcript","TEXT"),
                               ("detected_language","TEXT DEFAULT 'en'")]:
                try: ex(conn, f"ALTER TABLE documents ADD COLUMN IF NOT EXISTS {col} {defn}")
                except: pass
        else:
            ex(conn, """CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL)""")
            ex(conn, """CREATE TABLE IF NOT EXISTS chat_sessions (
                id TEXT PRIMARY KEY, user_email TEXT NOT NULL,
                session_name TEXT NOT NULL, created_at TEXT NOT NULL)""")
            ex(conn, """CREATE TABLE IF NOT EXISTS documents (
                id TEXT PRIMARY KEY, session_id TEXT, user_email TEXT NOT NULL,
                filename TEXT, transcript TEXT, translated_transcript TEXT,
                detected_language TEXT DEFAULT 'en', upload_time TEXT, insights TEXT)""")
            ex(conn, """CREATE TABLE IF NOT EXISTS chat_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT, document_id TEXT NOT NULL,
                question TEXT NOT NULL, answer TEXT NOT NULL, timestamp TEXT NOT NULL)""")
            for m in ["ALTER TABLE documents ADD COLUMN insights TEXT",
                      "ALTER TABLE documents ADD COLUMN upload_time TEXT",
                      "ALTER TABLE documents ADD COLUMN session_id TEXT",
                      "ALTER TABLE documents ADD COLUMN translated_transcript TEXT",
                      "ALTER TABLE documents ADD COLUMN detected_language TEXT DEFAULT 'en'"]:
                try: ex(conn, m)
                except: pass
        conn.commit()
        print(f"DB ready ({'PostgreSQL' if USE_POSTGRES else 'SQLite'}).")
    finally:
        conn.close()

init_db()

def allowed_file(f): return "." in f and f.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS
def strip_ext(f): return f.rsplit(".", 1)[0] if "." in f else f

# ── Groq ───────────────────────────────────────────────────────────────────────
def groq_chat(prompt, system="You are a helpful assistant.", max_tokens=800):
    for attempt in range(3):
        try:
            r = groq_client.chat.completions.create(
                model=GROQ_MODEL,
                messages=[{"role":"system","content":system},{"role":"user","content":prompt}],
                temperature=0, max_tokens=max_tokens,
            )
            return r.choices[0].message.content.strip()
        except Exception as e:
            print(f"Groq attempt {attempt+1} failed: {e}")
            if attempt < 2: time.sleep(3)
    raise Exception("Groq API unavailable after 3 attempts")

def detect_language(text):
    try:
        result = groq_chat(
            f"What language is this text? Reply with ONLY the 2-letter ISO code (en/hi/mr/ta/te etc).\n\nTEXT: {text[:300]}",
            system="You are a language detection expert.", max_tokens=5
        )
        code = result.strip().lower().replace("'","").replace('"','')[:2]
        return code if code.isalpha() else "en"
    except: return "en"

def translate_to_english(text, lang):
    if lang.lower() in ("en","english"): return text
    try:
        return groq_chat(
            f"Translate to English. Return ONLY the translated text.\n\nTEXT:\n{text[:5000]}\n\nTRANSLATION:",
            system="You are a professional translator.", max_tokens=2000
        )
    except Exception as e:
        print(f"Translation error: {e}"); return text

def generate_insights(transcript, detected_language="en"):
    prompt = f"""Extract a structured summary from this transcript. Write ALL insights in ENGLISH.

STRICT RULES:
- Output EXACTLY one bullet per category
- Format: • Category: single sentence summary (max 25 words)
- Skip a category only if truly not mentioned
- No intro text, no sub-bullets — just flat bullet lines

Categories: Main Topic, Key Requirements, Decisions Made, Action Items, Deadlines, Stakeholders, Technologies, Open Questions, Next Steps

TRANSCRIPT:
{transcript[:3500]}

OUTPUT:"""
    try:
        response = groq_chat(prompt, system="You are a business analyst.", max_tokens=800)
        lines = []
        for line in response.split("\n"):
            line = line.strip()
            if not line: continue
            if line.startswith(("-","*","–")): line = "• " + line[1:].strip()
            elif len(line) > 2 and line[0].isdigit() and line[1] in (".",")"):
                line = "• " + line[2:].strip()
            elif not line.startswith("•"): line = "• " + line
            lines.append(line)
        return "\n".join(lines) if lines else "• No insights could be extracted."
    except Exception as e:
        return f"• Error generating insights: {str(e)}"

def answer_question(question, original_transcript, translated_transcript=None, doc_language="en"):
    """
    Answer in the SAME language as the question.
    - Detect question language.
    - If question lang == doc lang: use original_transcript as context (preserves native terms).
    - If question lang == 'en' and doc is non-English: use translated_transcript for context.
    - Otherwise (question in a 3rd language): use translated_transcript (English) as context
      so the model can cross-reference, but still respond in question's language.
    """
    try:
        if len(question.strip()) < 4:
            q_lang = "en"
        else:
            q_lang = detect_language(question)
    except Exception:
        q_lang = "en"
    
    # Choose the best context
    if q_lang == doc_language and original_transcript:
        context_text = original_transcript
    elif translated_transcript:
        context_text = translated_transcript
    else:
        context_text = original_transcript or ""

    words     = set(question.lower().split())
    sentences = [s.strip() for s in context_text.replace("\n"," ").split(". ") if s.strip()]
    scored    = sorted(sentences, key=lambda s: sum(1 for w in words if w in s.lower() and len(w)>3), reverse=True)
    context   = ". ".join(scored[:8]) if scored else context_text[:3000]

    prompt = f"""Answer using ONLY the context below. Be concise (2-4 sentences). No filler phrases.
CRITICAL LANGUAGE RULE: The question is in language code '{q_lang}'. You MUST respond in that EXACT same language — not English, not any other language.
If the answer is not found in the context, respond in English with exactly: "This question is not related to the uploaded document. Please ask something relevant to the content.".

CONTEXT:
{context}

QUESTION: {question}
ANSWER (respond in language '{q_lang}' only):"""
    try:
        r = groq_chat(prompt, system=f"You are a precise multilingual document assistant. Always respond in the same language as the question (language code: {q_lang}). Never switch languages.", max_tokens=400)
        for p in ("ANSWER:","Answer:"): r = r.removeprefix(p).strip()
        return r
    except Exception as e:
        return f"Error: {str(e)}"

# ── Health ─────────────────────────────────────────────────────────────────────
@app.route("/", methods=["GET"])
def home():
    return jsonify({"status":"ok","service":"Speech2Spec API","version":"5.0"}), 200

@app.after_request
def add_headers(r):
    r.headers["ngrok-skip-browser-warning"] = "true"
    return r

# ── Auth ───────────────────────────────────────────────────────────────────────
@app.route("/signup", methods=["POST"])
def signup():
    d = request.get_json(silent=True) or {}
    name,email,pw = (d.get("name","")).strip(),(d.get("email","")).strip(),(d.get("password","")).strip()
    if not all([name,email,pw]): return jsonify({"error":"name, email, and password required"}), 400
    conn = get_conn()
    try:
        ex(conn, "INSERT INTO users (name,email,password) VALUES (?,?,?)", (name,email,pw))
        conn.commit()
        return jsonify({"message":"Signup successful"}), 201
    except Exception as e:
        if "unique" in str(e).lower() or "duplicate" in str(e).lower():
            return jsonify({"error":"An account with that email already exists"}), 409
        return jsonify({"error":str(e)}), 500
    finally: conn.close()

@app.route("/login", methods=["POST"])
def login():
    d = request.get_json(silent=True) or {}
    email,pw = (d.get("email","")).strip(),(d.get("password","")).strip()
    if not email or not pw: return jsonify({"error":"email and password required"}), 400
    conn = get_conn()
    try:
        user = fetchone(conn, "SELECT name,email FROM users WHERE LOWER(email)=LOWER(?) AND password=?", (email,pw))
        if not user: return jsonify({"error":"Invalid email or password"}), 401
        stored = user["email"]
        sess = fetchone(conn, "SELECT id FROM chat_sessions WHERE user_email=? ORDER BY created_at DESC LIMIT 1", (stored,))
        return jsonify({"message":"Login successful","name":user["name"],"email":stored,
                        "default_session_id": sess["id"] if sess else None}), 200
    finally: conn.close()

# ── Upload ─────────────────────────────────────────────────────────────────────
@app.route("/upload", methods=["POST"])
def upload_file():
    user_email = (request.form.get("email") or "").strip()
    session_id = (request.form.get("session_id") or "").strip() or None
    if not user_email: return jsonify({"error":"email required"}), 400

    conn = get_conn()
    try:
        user_row = fetchone(conn, "SELECT email FROM users WHERE LOWER(email)=LOWER(?)", (user_email,))
        if not user_row: return jsonify({"error":"User not found. Please log in again."}), 401
        stored_email = user_row["email"]
    finally: conn.close()

    if "file" not in request.files: return jsonify({"error":"No file in request"}), 400
    file = request.files["file"]
    if not file or file.filename == "": return jsonify({"error":"No file selected"}), 400
    if not allowed_file(file.filename): return jsonify({"error":"Unsupported file type"}), 400

    filename   = secure_filename(file.filename)
    ext        = filename.rsplit(".",1)[1].lower()
    unique_id  = str(uuid.uuid4())
    saved_path = os.path.join(UPLOAD_FOLDER, f"{unique_id}_{filename}")
    file.save(saved_path)

    try:
        detected_language     = "en"
        translated_transcript = None

        if ext == "txt":
            with open(saved_path,"r",encoding="utf-8",errors="replace") as f:
                original_transcript = f.read()
            detected_language = detect_language(original_transcript)
        elif ext == "pdf":
            import fitz
            pdf_doc = fitz.open(saved_path)
            pages = []
            for page in pdf_doc:
                text = page.get_text()
                if text.strip():
                    pages.append(text)
            pdf_doc.close()
            original_transcript = "\n".join(pages)
            detected_language = detect_language(original_transcript)
        elif ext == "docx":
            import docx as docxlib
            doc = docxlib.Document(saved_path)
            original_transcript = "\n".join(p.text for p in doc.paragraphs if p.text.strip())
            detected_language = detect_language(original_transcript)
        else:
            result = get_transcriber().transcribe_audio(saved_path)
            original_transcript = result["transcript"]
            detected_language   = result.get("detected_language","en")

        if not original_transcript.strip():
            return jsonify({"error":"No text could be extracted from the file."}), 422

        if detected_language.lower() not in ("en","english"):
            translated_transcript = translate_to_english(original_transcript, detected_language)
            english_transcript    = translated_transcript
        else:
            english_transcript = original_transcript

        conn = get_conn()
        try:
            if session_id:
                sess_row = fetchone(conn, "SELECT id,session_name FROM chat_sessions WHERE id=? AND LOWER(user_email)=LOWER(?)", (session_id,stored_email))
                if not sess_row:
                    session_id   = str(uuid.uuid4())
                    session_name = strip_ext(filename)
                    ex(conn,"INSERT INTO chat_sessions (id,user_email,session_name,created_at) VALUES (?,?,?,?)",
                       (session_id,stored_email,session_name,datetime.now().isoformat()))
                else:
                    session_name = sess_row["session_name"]
            else:
                session_id   = str(uuid.uuid4())
                session_name = strip_ext(filename)
                ex(conn,"INSERT INTO chat_sessions (id,user_email,session_name,created_at) VALUES (?,?,?,?)",
                   (session_id,stored_email,session_name,datetime.now().isoformat()))

            placeholder = "• Generating insights…"
            ex(conn, "INSERT INTO documents (id,session_id,user_email,filename,transcript,translated_transcript,detected_language,upload_time,insights) VALUES (?,?,?,?,?,?,?,?,?)",
               (unique_id,session_id,stored_email,filename,original_transcript,translated_transcript,detected_language,datetime.now().isoformat(),placeholder))
            conn.commit()
        finally: conn.close()

        def gen_insights():
            try:
                result = generate_insights(english_transcript, detected_language)
                c = get_conn()
                try:
                    ex(c,"UPDATE documents SET insights=? WHERE id=?",(result,unique_id))
                    c.commit()
                finally: c.close()
                print(f"Insights done for {unique_id}")
            except Exception as e:
                print(f"Insights error: {e}")
                c = get_conn()
                try:
                    ex(c,"UPDATE documents SET insights=? WHERE id=?",(f"• Error: {e}",unique_id))
                    c.commit()
                finally: c.close()

        threading.Thread(target=gen_insights, daemon=True).start()

        return jsonify({
            "message":"File processed successfully",
            "document_id":unique_id,"session_id":session_id,"session_name":session_name,
            "filename":filename,"transcript":original_transcript,
            "translated_transcript":translated_transcript,
            "detected_language":detected_language,"insights":placeholder,
        }), 200

    except Exception as e:
        if os.path.exists(saved_path): os.remove(saved_path)
        return jsonify({"error":str(e)}), 500

# ── Documents ──────────────────────────────────────────────────────────────────
@app.route("/documents", methods=["POST"])
def get_user_documents():
    d = request.get_json(silent=True) or {}
    email = (d.get("email") or "").strip()
    if not email: return jsonify({"error":"email required"}), 400
    conn = get_conn()
    try:
        sessions = fetchall(conn,"SELECT id,session_name,created_at FROM chat_sessions WHERE LOWER(user_email)=LOWER(?) ORDER BY created_at DESC",(email,))
        result = []
        for s in sessions:
            docs = fetchall(conn,"SELECT id,filename FROM documents WHERE session_id=? ORDER BY upload_time ASC",(s["id"],))
            result.append({"session_id":s["id"],"session_name":s["session_name"],"created_at":s["created_at"],
                           "documents":[{"id":d["id"],"filename":d["filename"]} for d in docs]})
        orphans = fetchall(conn,"SELECT id,filename,upload_time FROM documents WHERE (session_id IS NULL OR session_id='') AND LOWER(user_email)=LOWER(?) ORDER BY upload_time DESC",(email,))
        for d in orphans:
            result.append({"session_id":d["id"],"session_name":strip_ext(d["filename"] or "Untitled"),
                           "created_at":d["upload_time"] or "","documents":[{"id":d["id"],"filename":d["filename"]}]})
        return jsonify(result), 200
    finally: conn.close()

@app.route("/session_documents", methods=["POST"])
def get_session_documents():
    d = request.get_json(silent=True) or {}
    email,sid = (d.get("email") or "").strip(),(d.get("session_id") or "").strip()
    if not email or not sid: return jsonify({"error":"email and session_id required"}), 400
    conn = get_conn()
    try:
        sess = fetchone(conn,"SELECT id FROM chat_sessions WHERE id=? AND LOWER(user_email)=LOWER(?)",(sid,email))
        if sess:
            rows = fetchall(conn,"SELECT id,filename,transcript,translated_transcript,detected_language,insights FROM documents WHERE session_id=? ORDER BY upload_time ASC",(sid,))
        else:
            rows = fetchall(conn,"SELECT id,filename,transcript,translated_transcript,detected_language,insights FROM documents WHERE id=? AND LOWER(user_email)=LOWER(?)",(sid,email))
        return jsonify([{"document_id":r["id"],"filename":r["filename"],
                         "transcript":r["transcript"] or "","translated_transcript":r["translated_transcript"] or "",
                         "detected_language":r["detected_language"] or "en","insights":r["insights"] or ""} for r in rows]), 200
    finally: conn.close()

@app.route("/document_transcript", methods=["POST"])
def get_document_transcript():
    d = request.get_json(silent=True) or {}
    email,doc_id = (d.get("email") or "").strip(),(d.get("document_id") or "").strip()
    if not email or not doc_id: return jsonify({"error":"email and document_id required"}), 400
    conn = get_conn()
    try:
        row = fetchone(conn,"SELECT filename,transcript,translated_transcript,detected_language,insights FROM documents WHERE id=? AND LOWER(user_email)=LOWER(?)",(doc_id,email))
        if not row: return jsonify({"error":"Document not found"}), 404
        return jsonify({"filename":row["filename"],"transcript":row["transcript"],
                        "translated_transcript":row["translated_transcript"] or "",
                        "detected_language":row["detected_language"] or "en","insights":row["insights"] or ""}), 200
    finally: conn.close()

@app.route("/insights_status", methods=["POST"])
def insights_status():
    d = request.get_json(silent=True) or {}
    doc_id = (d.get("document_id") or "").strip()
    if not doc_id: return jsonify({"error":"document_id required"}), 400
    conn = get_conn()
    try:
        row = fetchone(conn,"SELECT insights FROM documents WHERE id=?",(doc_id,))
        if not row: return jsonify({"ready":False,"insights":""}), 404
        ins = row["insights"] or ""
        return jsonify({"ready": bool(ins and "Generating insights" not in ins),"insights":ins}), 200
    finally: conn.close()

@app.route("/update_transcript", methods=["POST"])
def update_transcript():
    d = request.get_json(silent=True) or {}
    email,doc_id,transcript = (d.get("email") or "").strip(),(d.get("document_id") or "").strip(),(d.get("transcript") or "").strip()
    if not all([email,doc_id,transcript]): return jsonify({"error":"email, document_id, and transcript required"}), 400
    conn = get_conn()
    try:
        row = fetchone(conn,"SELECT id,detected_language FROM documents WHERE id=? AND LOWER(user_email)=LOWER(?)",(doc_id,email))
        if not row: return jsonify({"error":"Document not found or access denied"}), 404
        detected_language = row["detected_language"] or "en"
        translated_transcript = None
        if detected_language.lower() not in ("en","english"):
            translated_transcript = translate_to_english(transcript, detected_language)
            english_transcript    = translated_transcript
        else:
            english_transcript = transcript
        ex(conn,"UPDATE documents SET transcript=?,translated_transcript=?,insights=? WHERE id=?",
           (transcript,translated_transcript,"• Generating insights…",doc_id))
        conn.commit()
    finally: conn.close()

    def regen():
        try:
            result = generate_insights(english_transcript, detected_language)
            c = get_conn()
            try: ex(c,"UPDATE documents SET insights=? WHERE id=?",(result,doc_id)); c.commit()
            finally: c.close()
        except Exception as e:
            c = get_conn()
            try: ex(c,"UPDATE documents SET insights=? WHERE id=?",(f"• Error: {e}",doc_id)); c.commit()
            finally: c.close()

    threading.Thread(target=regen, daemon=True).start()
    return jsonify({"insights":"• Generating insights…","translated_transcript":translated_transcript or ""}), 200

# ── Chat ───────────────────────────────────────────────────────────────────────
@app.route("/ask", methods=["POST"])
def ask_question_route():
    d = request.get_json(silent=True) or {}
    email,doc_id,question = (d.get("email") or "").strip(),(d.get("document_id") or "").strip(),(d.get("question") or "").strip()
    if not all([email,doc_id,question]): return jsonify({"error":"email, document_id, and question required"}), 400
    conn = get_conn()
    try:
        row = fetchone(conn,"SELECT transcript,translated_transcript,detected_language FROM documents WHERE id=? AND LOWER(user_email)=LOWER(?)",(doc_id,email))
        if not row: return jsonify({"error":"Document not found"}), 404
        answer = answer_question(
            question,
            original_transcript=row["transcript"] or "",
            translated_transcript=row["translated_transcript"] or "",
            doc_language=(row["detected_language"] or "en").lower()
        )
        ex(conn,"INSERT INTO chat_history (document_id,question,answer,timestamp) VALUES (?,?,?,?)",
           (doc_id,question,answer,datetime.now().isoformat()))
        conn.commit()
        return jsonify({"answer":answer}), 200
    finally: conn.close()

@app.route("/chat_history", methods=["POST"])
def get_chat_history():
    d = request.get_json(silent=True) or {}
    doc_id = (d.get("document_id") or "").strip()
    if not doc_id: return jsonify({"error":"document_id required"}), 400
    conn = get_conn()
    try:
        rows = fetchall(conn,"SELECT question,answer,timestamp FROM chat_history WHERE document_id=? ORDER BY timestamp",(doc_id,))
        return jsonify([{"question":r["question"],"answer":r["answer"],"timestamp":r["timestamp"]} for r in rows]), 200
    finally: conn.close()

@app.route("/clear", methods=["POST"])
def clear_chat_history():
    d = request.get_json(silent=True) or {}
    doc_id = (d.get("document_id") or "").strip()
    if not doc_id: return jsonify({"error":"document_id required"}), 400
    conn = get_conn()
    try: ex(conn,"DELETE FROM chat_history WHERE document_id=?",(doc_id,)); conn.commit()
    finally: conn.close()
    return jsonify({"message":"Cleared"}), 200

@app.route("/delete_session", methods=["POST"])
def delete_session():
    d = request.get_json(silent=True) or {}
    email,sid = (d.get("email") or "").strip(),(d.get("session_id") or "").strip()
    if not email or not sid: return jsonify({"error":"email and session_id required"}), 400
    conn = get_conn()
    try:
        ex(conn,"DELETE FROM chat_history WHERE document_id IN (SELECT id FROM documents WHERE session_id=?)",(sid,))
        ex(conn,"DELETE FROM documents WHERE session_id=?",(sid,))
        ex(conn,"DELETE FROM chat_sessions WHERE id=? AND LOWER(user_email)=LOWER(?)",(sid,email))
        conn.commit()
    finally: conn.close()
    return jsonify({"message":"Deleted"}), 200

@app.route("/rename_session", methods=["POST"])
def rename_session():
    d = request.get_json(silent=True) or {}
    email,sid,new_name = (d.get("email") or "").strip(),(d.get("session_id") or "").strip(),(d.get("new_name") or "").strip()
    if not all([email,sid,new_name]): return jsonify({"error":"email, session_id, new_name required"}), 400
    conn = get_conn()
    try: ex(conn,"UPDATE chat_sessions SET session_name=? WHERE id=? AND LOWER(user_email)=LOWER(?)",(new_name,sid,email)); conn.commit()
    finally: conn.close()
    return jsonify({"message":"Renamed"}), 200

# ── Export Q&A ─────────────────────────────────────────────────────────────────
@app.route("/export_qa", methods=["POST"])
def export_qa():
    """
    Returns a plain-text Q&A export in the format:
        <Filename>
        Q: ...
        A: ...
        Q: ...
        A: ...
    """
    d = request.get_json(silent=True) or {}
    doc_id = (d.get("document_id") or "").strip()
    email  = (d.get("email") or "").strip()
    if not doc_id or not email:
        return jsonify({"error":"document_id and email required"}), 400
    conn = get_conn()
    try:
        doc  = fetchone(conn,"SELECT filename FROM documents WHERE id=? AND LOWER(user_email)=LOWER(?)",(doc_id,email))
        if not doc: return jsonify({"error":"Document not found"}), 404
        rows = fetchall(conn,"SELECT question,answer FROM chat_history WHERE document_id=? ORDER BY timestamp",(doc_id,))
        if not rows: return jsonify({"error":"No Q&A history found"}), 404
        filename = strip_ext(doc["filename"] or "Document")
        lines = [filename, ""]
        for r in rows:
            lines.append(f"Q: {r['question']}")
            lines.append(f"A: {r['answer']}")
            lines.append("")
        content = "\n".join(lines).strip()
        return jsonify({"content": content, "filename": f"{filename}.txt"}), 200
    finally: conn.close()

# ── New Session ────────────────────────────────────────────────────────────────
@app.route("/new_session", methods=["POST"])
def new_session():
    """
    Creates a blank named session for a user (used by 'New Chat' button before upload).
    Returns session_id so the frontend can attach the subsequent upload to it.
    """
    d = request.get_json(silent=True) or {}
    email = (d.get("email") or "").strip()
    name  = (d.get("name") or "New Chat").strip()
    if not email: return jsonify({"error":"email required"}), 400
    conn = get_conn()
    try:
        user_row = fetchone(conn,"SELECT email FROM users WHERE LOWER(email)=LOWER(?)",(email,))
        if not user_row: return jsonify({"error":"User not found"}), 401
        stored_email = user_row["email"]
        session_id   = str(uuid.uuid4())
        ex(conn,"INSERT INTO chat_sessions (id,user_email,session_name,created_at) VALUES (?,?,?,?)",
           (session_id,stored_email,name,datetime.now().isoformat()))
        conn.commit()
        return jsonify({"session_id":session_id,"session_name":name}), 201
    finally: conn.close()

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)