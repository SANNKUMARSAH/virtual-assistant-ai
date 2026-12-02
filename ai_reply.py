import json
import logging
import os
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

logger = logging.getLogger(__name__)

MODEL = "gemini-3.1-flash-lite"
ENDPOINT = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"


def answer_question(question, history=()):
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        return {"message": "AI answers are not activated yet. Time, notes, and web search are available."}, 503

    contents = []
    for turn in history:
        contents.extend([
            {"role": "user", "parts": [{"text": turn["question"]}]},
            {"role": "model", "parts": [{"text": turn["answer"]}]},
        ])
    contents.append({"role": "user", "parts": [{"text": question}]})

    payload = {
        "systemInstruction": {"parts": [{"text": (
            "You are a helpful virtual assistant. Answer in the user's language, including Hinglish. "
            "Keep answers clear and concise. Say when you are unsure. "
            "You cannot browse the web or act on the user's device."
        )}]},
        "contents": contents,
        "generationConfig": {"maxOutputTokens": 700},
    }
    request = Request(
        ENDPOINT,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    try:
        with urlopen(request, timeout=15) as response:
            result = json.load(response)
    except HTTPError as error:
        reason = "unknown"
        try:
            provider_error = json.load(error).get("error", {})
            for detail in provider_error.get("details", []):
                code = detail.get("reason")
                if code in {"API_KEY_INVALID", "API_KEY_EXPIRED", "API_KEY_SERVICE_BLOCKED",
                            "ACCESS_TOKEN_TYPE_UNSUPPORTED", "SERVICE_DISABLED"}:
                    reason = code
                    break
            if "location is not supported" in provider_error.get("message", "").lower():
                reason = "LOCATION_UNSUPPORTED"
        except (ValueError, AttributeError, TypeError, OSError):
            pass
        logger.warning("Gemini API returned HTTP %d (%s)", error.code, reason)
        if error.code == 429:
            return {"message": "The free AI quota is currently limited. Try again later."}, 429
        return {"message": "AI is temporarily unavailable. Try again later."}, 502
    except (URLError, TimeoutError, ValueError) as error:
        logger.warning("Gemini request failed: %s", type(error).__name__)
        return {"message": "AI is temporarily unavailable. Try again later."}, 502

    candidates = result.get("candidates") or []
    parts = candidates[0].get("content", {}).get("parts", []) if candidates else []
    answer = "\n".join(part.get("text", "") for part in parts if not part.get("thought")).strip()
    if not answer:
        return {"message": "AI could not answer this question. Try rephrasing it."}, 422
    return {"action": "ai", "message": answer}, 200
