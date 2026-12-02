# Voxa · Hindi & English Voice Assistant

Voxa is a browser-based voice assistant that answers questions with Google Gemini. You can speak or type, ask follow-up questions, and listen to the answers in Hindi or English.

**[Try the live demo](https://sanni-virtual-assistant-us.onrender.com)**

## Try a conversation

1. Select **Hindi** or **English (India)**.
2. Click **Use mic** and allow microphone access, or type your question.
3. Ask **“Python aur Java mein kya difference hai?”**
4. Follow up with **“Dono ka ek simple code example do.”**

Voxa uses the last three AI exchanges as context for follow-up questions. **Clear chat** resets that context.

## Features

| Feature | What you can do |
| --- | --- |
| Voice and text input | Speak in Hindi or English, or type your question |
| Gemini answers | Ask general questions and follow up within the same chat |
| Spoken replies | Hear automatic replies to voice questions, replay answers, or stop playback |
| Copy answer | Copy any reply with one click |
| Quick commands | Check the current time or date, open a supported website, or search Google |
| Saved notes | Type `note: Call the client tomorrow` to save a note on your device |
| Responsive interface | Use Voxa on desktop or mobile |

Voice input depends on browser support and microphone permission. Typed questions work without microphone access. AI questions and recent replies are sent to Google Gemini. Saved notes stay in your browser.

## Tech stack

- **Frontend:** HTML, CSS, and JavaScript
- **Voice:** Browser Speech Recognition and Speech Synthesis APIs
- **Backend:** Python and Flask
- **AI:** Google Gemini 3.1 Flash-Lite
- **Deployment:** Gunicorn on Render

## Run locally

```bash
git clone https://github.com/SANNKUMARSAH/virtual-assistant-ai.git
cd virtual-assistant-ai
python -m pip install -r requirements-web.txt
```

Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey). Set it in your terminal environment before starting Flask.

**Windows PowerShell**

```powershell
$env:GEMINI_API_KEY = "your-api-key"
python -m flask --app web_app run
```

**macOS or Linux**

```bash
export GEMINI_API_KEY="your-api-key"
python -m flask --app web_app run
```

Open **http://127.0.0.1:5000**. Built-in commands and sample answers also work without a Gemini key. Keep your key out of GitHub and frontend code.

## Project structure

```text
virtual-assistant-ai/
├── web/
│   ├── index.html           # Chat interface
│   ├── style.css            # Responsive layouts
│   └── app.js               # Chat, microphone, speech, and notes
├── web_app.py               # Flask routes and local commands
├── ai_reply.py              # Gemini integration
├── requirements-web.txt     # Web dependencies
└── assistant.py             # Original desktop assistant
```

## Author

**Sanni Kumar** · [GitHub](https://github.com/SANNKUMARSAH) · [Portfolio](https://portfolio-6pgk.vercel.app/)
