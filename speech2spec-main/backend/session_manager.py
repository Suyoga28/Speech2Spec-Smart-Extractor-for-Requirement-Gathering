import time
import json
import os

SESSION_FILE = "sessions.json"
MAX_SESSIONS = 3

# ============================
# LOAD SESSIONS
# ============================
def load_sessions():
    if not os.path.exists(SESSION_FILE):
        return []

    try:
        with open(SESSION_FILE, "r") as f:
            return json.load(f)
    except:
        return []

# ============================
# SAVE SESSION (WITH NAME)
# ============================
def save_session(session_id, session_name):
    sessions = load_sessions()

    sessions.append({
        "id": session_id,
        "name": session_name
    })

    # Keep only last 3 sessions
    sessions = sessions[-MAX_SESSIONS:]

    with open(SESSION_FILE, "w") as f:
        json.dump(sessions, f, indent=2)

# ============================
# CREATE SESSION
# ============================
def create_session(file_path):
    session_id = f"session_{int(time.time())}"

    file_name = os.path.basename(file_path)
    session_name = file_name.replace(".txt", "")

    save_session(session_id, session_name)

    return session_id

# ============================
# SHOW SESSIONS
# ============================
def show_sessions():
    sessions = load_sessions()

    if not sessions:
        print("❌ No previous sessions found.")
        return []

    print("\n📜 Available Sessions:")

    for i, s in enumerate(sessions):
        print(f"{i+1}. {s['name']}")

    return sessions

# ============================
# SELECT SESSION
# ============================
def select_session():
    sessions = show_sessions()

    if not sessions:
        return None

    try:
        choice = int(input("\nSelect session number: ")) - 1

        if 0 <= choice < len(sessions):
            selected = sessions[choice]
            print(f"\n🔁 Continuing: {selected['name']}")
            return selected["id"]
        else:
            print("❌ Invalid choice.")
            return None

    except:
        print("❌ Invalid input.")
        return None


# ============================
# CHAT HISTORY
# ============================
chat_history = []

def update_history(query, answer):
    chat_history.append({
        "query": query,
        "answer": answer
    })