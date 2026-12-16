import chromadb
import uuid
from document_processor import embed

DB_PATH = "./chroma_fresh_db"
COLLECTION_NAME = "fresh_requirements_collection"

def init_db():
    client = chromadb.PersistentClient(path=DB_PATH)
    return client.get_or_create_collection(name=COLLECTION_NAME)

def store(collection, chunks, embeddings, session_id):
    collection.add(
        documents=chunks,
        embeddings=embeddings,
        ids=[str(uuid.uuid4()) for _ in chunks],
        metadatas=[{"session": session_id} for _ in chunks]
    )
    print(f"✅ Stored {len(chunks)} chunks")

def retrieve(collection, query, session_id, top_k=5):
    """
    Retrieve top_k relevant documents for the query, filtered by session_id.
    """
    from document_processor import embed
    
    query_embedding = embed([query])[0]

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=top_k,
        where={"session": session_id}
    )

    if not results.get("documents") or not results["documents"][0]:
        return []

    return results["documents"][0]