# audio_RAG.py
# Role: Handles audio transcription via Deepgram API (replaces Vosk + FFmpeg).
# Deepgram auto-detects language, supports mp3/wav/m4a/ogg etc.
# Returns transcript text + detected language code.

import os
import httpx


class CompleteAudioRAG:
    def __init__(self, deepgram_api_key: str, **kwargs):
        """
        deepgram_api_key: from https://console.deepgram.com
        kwargs: absorbs any legacy params (vosk_model_path, ollama_model etc.)
        """
        if not deepgram_api_key:
            raise ValueError("DEEPGRAM_API_KEY is required")
        self.api_key = deepgram_api_key
        self.transcript_text = None
        print("Deepgram transcriber ready.")

    def transcribe_audio(self, audio_path: str, output_txt_path: str = None) -> dict:
        """
        Transcribe an audio file using Deepgram Nova-2 model.

        Supports: mp3, wav, m4a, ogg, flac, webm, mp4 etc.
        Auto-detects language.

        Returns:
            {
                "transcript":         str,   # transcribed text in original language
                "detected_language":  str,   # e.g. "hi", "en", "mr"
            }
        """
        print(f"Transcribing with Deepgram: {audio_path}")

        if not os.path.exists(audio_path):
            raise FileNotFoundError(f"File not found: {audio_path}")

        # Detect MIME type from extension
        ext = audio_path.rsplit(".", 1)[-1].lower()
        mime_map = {
            "mp3":  "audio/mpeg",
            "wav":  "audio/wav",
            "m4a":  "audio/mp4",
            "ogg":  "audio/ogg",
            "flac": "audio/flac",
            "webm": "audio/webm",
            "mp4":  "audio/mp4",
        }
        content_type = mime_map.get(ext, "audio/mpeg")

        with open(audio_path, "rb") as f:
            audio_data = f.read()

        # Deepgram Nova-2 with language detection
        url = (
            "https://api.deepgram.com/v1/listen"
            "?model=nova-2"
            "&detect_language=true"
            "&punctuate=true"
            "&smart_format=true"
        )

        headers = {
            "Authorization": f"Token {self.api_key}",
            "Content-Type":  content_type,
        }

        response = httpx.post(url, headers=headers, content=audio_data, timeout=300)

        if response.status_code != 200:
            raise RuntimeError(
                f"Deepgram API error {response.status_code}: {response.text}"
            )

        result        = response.json()
        transcript    = (
            result
            .get("results", {})
            .get("channels", [{}])[0]
            .get("alternatives", [{}])[0]
            .get("transcript", "")
            .strip()
        )
        detected_lang = (
            result
            .get("results", {})
            .get("channels", [{}])[0]
            .get("detected_language", "en")
        )

        if not transcript:
            raise ValueError("Deepgram produced no transcription. Check audio quality.")

        self.transcript_text = transcript
        print(f"Transcription done. {len(transcript)} chars. Language: {detected_lang}")

        # Optionally save to txt
        if output_txt_path:
            os.makedirs(os.path.dirname(output_txt_path) or ".", exist_ok=True)
            with open(output_txt_path, "w", encoding="utf-8") as f:
                f.write(transcript)

        return {
            "transcript":        transcript,
            "detected_language": detected_lang,
        }