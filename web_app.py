import re
from urllib.parse import urlencode

from flask import Flask, jsonify, request

from ai_reply import answer_question

app = Flask(__name__, static_folder="web", static_url_path="/assets")
app.config["MAX_CONTENT_LENGTH"] = 32768

SITES = {
    "youtube": "https://www.youtube.com/",
    "google": "https://www.google.com/",
    "github": "https://github.com/",
}


QUICK_ANSWERS = {
    "what is python": "Python is a programming language used for web development, automation, data analysis and AI.",
    "python kya hai": "पायथन एक प्रोग्रामिंग भाषा है। इसका उपयोग वेबसाइट, ऑटोमेशन, डेटा विश्लेषण और एआई में होता है।",
    "पायथन क्या है": "पायथन एक प्रोग्रामिंग भाषा है। इसका उपयोग वेबसाइट, ऑटोमेशन, डेटा विश्लेषण और एआई में होता है।",
    "what is ai": "Artificial intelligence refers to software that can perform tasks such as recognizing speech or answering questions.",
    "ai kya hai": "एआई ऐसी तकनीक है जिससे सॉफ्टवेयर सवालों के जवाब देने या आवाज़ पहचानने जैसे काम कर सकता है।",
    "एआई क्या है": "एआई ऐसी तकनीक है जिससे सॉफ्टवेयर सवालों के जवाब देने या आवाज़ पहचानने जैसे काम कर सकता है।",
    "what is java": "Java is a programming language widely used for backend systems and large applications.",
    "java kya hai": "जावा एक प्रोग्रामिंग भाषा है। इसका उपयोग बैकएंड और बड़े सॉफ्टवेयर सिस्टम बनाने में होता है।",
    "जावा क्या है": "जावा एक प्रोग्रामिंग भाषा है। इसका उपयोग बैकएंड और बड़े सॉफ्टवेयर सिस्टम बनाने में होता है।",
}


@app.get("/")
def home():
    return app.send_static_file("index.html")


@app.post("/api/command")
def command():
    body = request.get_json(silent=True)
    text = body.get("text") if isinstance(body, dict) else None
    if not isinstance(text, str) or not (text := text.strip()) or len(text) > 500:
        return jsonify(message="Enter a command between 1 and 500 characters."), 400

    key = text.lower().rstrip(".!?।").strip()
    if key in {"time", "what time is it", "what time is it?", "tell me the time", "what is the time", "what is time", "what’s the time", "what's the time", "व्हाट इस टाइम", "व्हाट इज टाइम", "व्हाट इज़ टाइम", "व्हाट इज द टाइम", "समय क्या है", "अभी कितने बजे हैं"}:
        return jsonify(action="time")
    if key in {"date", "what is the date", "what is the date?", "tell me the date", "आज की तारीख क्या है"}:
        return jsonify(action="date")

    if key.startswith("open ") and key[5:] in SITES:
        site = key[5:]
        return jsonify(message=f"Open {site.title()} using the link below.", url=SITES[site])

    note = re.fullmatch(r"(?:take a |save a )?note\b(?:\s*:\s*|\s+)?(.*)", text, re.I)
    if note:
        value = note[1].strip()
        if not value:
            return jsonify(message="Type “note” followed by what you want to save.")
        return jsonify(action="note", note=value, message="Note saved on this browser.")

    if not re.match(r"^search(?:\s|$)", key):
        history = body.get("history", [])
        if not isinstance(history, list) or len(history) > 3 or any(
            not isinstance(turn, dict)
            or not isinstance(turn.get("question"), str)
            or not 1 <= len(turn["question"]) <= 500
            or not isinstance(turn.get("answer"), str)
            or not 1 <= len(turn["answer"]) <= 1400
            for turn in history
        ):
            return jsonify(message="Invalid conversation history. Clear chat and try again."), 400
        payload, status = answer_question(text, history)
        if status != 200 and key in QUICK_ANSWERS:
            return jsonify(action="quick_answer", message=QUICK_ANSWERS[key])
        return jsonify(payload), status

    query = re.sub(r"^search(?:\s+for)?\s+", "", text, flags=re.I)
    if key in {"search", "search for"}:
        return jsonify(message="Type “search for” followed by what you want to find.")
    return jsonify(
        message=f"Search Google for “{query}”.",
        url="https://www.google.com/search?" + urlencode({"q": query}),
    )
