# Virtual Assistant

A Python assistant for checking the time or date, opening websites, searching Google and saving quick notes.

## Web version

Type a command or use your microphone in a supported browser. Try `time`, `open YouTube`, `search for Python tutorials` or `note: Practice Python`. General questions use Gemini 3.1 Flash-Lite when `GEMINI_API_KEY` is set on the server. The key belongs in your environment variables. For free usage, use a Gemini API project on the free tier. Web notes are saved in your browser. Time and date use your device's settings.

To run locally:

```bash
pip install -r requirements-web.txt
python -m flask --app web_app run
```

Open http://127.0.0.1:5000.

## Desktop version

The original desktop assistant uses SpeechRecognition and pyttsx3.

```bash
pip install -r requirements.txt
pip install PyAudio
python assistant.py
```

**Author** · Sanni Kumar
