import re
from urllib.parse import urlencode

from flask import Flask, jsonify, request

from ai_reply import answer_question

app = Flask(__name__, static_folder="web", static_url_path="/assets")
app.config["MAX_CONTENT_LENGTH"] = 8192

SITES = {
    "youtube": "https://www.youtube.com/",
    "google": "https://www.google.com/",
    "github": "https://github.com/",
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

    key = text.lower()
    if key in {"time", "what time is it", "what time is it?", "tell me the time"}:
        return jsonify(action="time")
    if key in {"date", "what is the date", "what is the date?", "tell me the date"}:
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
        payload, status = answer_question(text)
        return jsonify(payload), status

    query = re.sub(r"^search(?:\s+for)?\s+", "", text, flags=re.I)
    if key in {"search", "search for"}:
        return jsonify(message="Type “search for” followed by what you want to find.")
    return jsonify(
        message=f"Search Google for “{query}”.",
        url="https://www.google.com/search?" + urlencode({"q": query}),
    )
