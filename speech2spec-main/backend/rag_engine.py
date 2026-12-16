from document_processor import model, sentence_cache

def generate_answer(query, docs):
    query_embedding = model.encode([query])[0]

    scored_sentences = []

    for doc in docs:
        sentences = doc.split(". ")

        for sentence in sentences:
            sentence = sentence.strip()

            if len(sentence) < 5:
                continue

            # Cache embeddings
            if sentence not in sentence_cache:
                sentence_cache[sentence] = model.encode([sentence])[0]

            sentence_embedding = sentence_cache[sentence]

            # Dot product similarity
            score = sum(q * s for q, s in zip(query_embedding, sentence_embedding))

            scored_sentences.append((score, sentence))

    scored_sentences.sort(reverse=True, key=lambda x: x[0])

    top_results = scored_sentences[:3]

    # Remove redundancy
    unique_sentences = []
    for score, sentence in top_results:
        if sentence not in unique_sentences:
            unique_sentences.append(sentence)

    if not unique_sentences:
        return "❌ No precise answer found."

    # Explainability
    print("\n🔎 Top Matches:")
    for score, sentence in top_results:
        print(f"Score: {round(score, 3)} → {sentence}")

    return " ".join(unique_sentences)