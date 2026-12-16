from sentence_transformers import SentenceTransformer

# Load model once
model = SentenceTransformer('all-MiniLM-L6-v2')

# Cache
sentence_cache = {}

def embed(texts):
    return model.encode(texts).tolist()

def clean_text(text):
    return text.replace("\n", " ").replace("  ", " ")

def chunk_text(text, chunk_size=400):
    sentences = text.split(". ")
    chunks = []
    current_chunk = ""

    for sentence in sentences:
        if len(current_chunk) + len(sentence) < chunk_size:
            current_chunk += sentence + ". "
        else:
            chunks.append(current_chunk.strip())
            current_chunk = sentence + ". "

    if current_chunk:
        chunks.append(current_chunk.strip())

    return chunks

def process_document(text):
    text = clean_text(text)
    chunks = chunk_text(text)
    embeddings = embed(chunks)
    return chunks, embeddings