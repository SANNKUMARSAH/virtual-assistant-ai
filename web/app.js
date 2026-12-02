const form = document.querySelector("#ask");
const field = document.querySelector("#command");
const send = form.querySelector('[type="submit"]');
const messages = document.querySelector("#messages");
const welcome = document.querySelector("#welcome");
const status = document.querySelector("#status");
const clear = document.querySelector("#clear");
const stop = document.querySelector("#stop-speaking");
const history = [];
const mic = document.querySelector("#mic");
const voiceLanguage = document.querySelector("#voice-language");
const canSpeak = "speechSynthesis" in window;

let activeSpeech;

function stopSpeaking() {
  activeSpeech = undefined;
  stop.hidden = true;
  if (canSpeak) speechSynthesis.cancel();
}

function speakReply(text) {
  if (!canSpeak) return;
  stopSpeaking();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = /[\u0900-\u097f]/u.test(text) ? "hi-IN" : "en-IN";
  activeSpeech = utterance;
  const finish = () => {
    if (activeSpeech === utterance) {
      activeSpeech = undefined;
      stop.hidden = true;
    }
  };
  utterance.onend = finish;
  utterance.onerror = finish;
  stop.hidden = false;
  speechSynthesis.speak(utterance);
}

stop.addEventListener("click", stopSpeaking);

function addMessage(text, { user = false, spoken = false, url } = {}) {
  welcome.hidden = true;
  const bubble = document.createElement("div");
  bubble.className = user ? "message user" : "message";
  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  bubble.append(paragraph);

  if (url) {
    const result = document.createElement("a");
    result.href = url;
    result.target = "_blank";
    result.rel = "noopener noreferrer";
    result.textContent = "Open in new tab ↗";
    bubble.append(result);
  }
  if (!user && canSpeak) {
    const replay = document.createElement("button");
    replay.type = "button";
    replay.textContent = "Read aloud";
    replay.addEventListener("click", () => speakReply(text));
    bubble.append(replay);
  }
  if (!user && navigator.clipboard?.writeText) {
    const copy = document.createElement("button");
    copy.type = "button";
    copy.textContent = "Copy answer";
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(text);
        copy.textContent = "Copied";
      } catch {
        copy.textContent = "Copy failed";
      }
    });
    bubble.append(copy);
  }
  messages.append(bubble);
  messages.scrollTop = messages.scrollHeight;
  if (spoken) speakReply(text);
}

clear.addEventListener("click", () => {
  stopSpeaking();
  history.length = 0;
  messages.replaceChildren(welcome);
  welcome.hidden = false;
  clear.disabled = true;
  status.textContent = "";
  field.focus();
});

const notesList = document.querySelector("#notes");
const empty = document.querySelector("#empty");
const notesKey = "virtual-assistant-notes";

function readNotes() {
  try {
    const notes = JSON.parse(localStorage.getItem(notesKey));
    return Array.isArray(notes) ? notes.filter((note) => typeof note === "string") : [];
  } catch {
    return [];
  }
}

function showNotes(notes) {
  notesList.replaceChildren(...notes.map((note) => {
    const item = document.createElement("li");
    item.textContent = note;
    return item;
  }));
  empty.hidden = notes.length > 0;
}

let voiceSubmission = false;

showNotes(readNotes());

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const spoken = voiceSubmission;
  voiceSubmission = false;
  const text = field.value.trim();
  if (!text || send.disabled) return;
  send.disabled = true;
  clear.disabled = true;
  addMessage(text, { user: true });
  field.value = "";
  status.textContent = "Working on it…";
  try {
    const response = await fetch("/api/command", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, history }),
    });
    const result = await response.json();
    if (!response.ok) {
      addMessage(result.message || "Could not process the command.", { spoken });
      return;
    }
    if (result.action === "time") {
      result.message = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    }
    if (result.action === "date") {
      result.message = new Date().toLocaleDateString([], { dateStyle: "full" });
    }
    if (result.action === "note") {
      const notes = [result.note, ...readNotes()];
      try {
        localStorage.setItem(notesKey, JSON.stringify(notes));
        showNotes(notes);
      } catch {
        result.message = "Your browser did not allow the note to be saved.";
      }
    }
    if (result.action === "ai" || result.action === "quick_answer") {
      history.push({ question: text, answer: result.message.slice(0, 1400) });
      if (history.length > 3) history.shift();
    }
    addMessage(result.message, { spoken, url: result.url });
  } catch {
    addMessage("Could not process the command. Please try again.", { spoken });
  } finally {
    send.disabled = false;
    clear.disabled = false;
    status.textContent = "";
  }
});

document.querySelectorAll("[data-command]").forEach((button) => {
  button.addEventListener("click", () => {
    field.value = button.dataset.command;
    if (field.value.endsWith(" ")) field.focus();
    else form.requestSubmit();
  });
});

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (Recognition) {
  const recognition = new Recognition();
  let receivedResult = false;
  let failed = false;
  mic.addEventListener("click", () => {
    if (send.disabled) return;
    stopSpeaking();
    receivedResult = false;
    failed = false;
    recognition.lang = voiceLanguage.value;
    try {
      recognition.start();
      mic.disabled = true;
      mic.setAttribute("aria-pressed", "true");
      status.textContent = "Listening… ask your question.";
    } catch {
      status.textContent = "Microphone unavailable. You can type your question.";
    }
  });
  recognition.onresult = (event) => {
    receivedResult = true;
    const transcript = event.results[0][0].transcript.trim();
    if (!transcript || send.disabled) return;
    field.value = transcript.slice(0, 500);
    voiceSubmission = true;
    form.requestSubmit();
  };
  recognition.onerror = (event) => {
    failed = true;
    const message = event.error === "not-allowed"
      ? "Allow microphone access in your browser, then tap Use mic again."
      : "I couldn’t hear the question. Try again or type it below.";
    status.textContent = message;
  };
  recognition.onend = () => {
    mic.disabled = false;
    mic.setAttribute("aria-pressed", "false");
    if (!receivedResult && !failed) status.textContent = "No speech heard. Tap Use mic to try again.";
  };
} else {
  voiceLanguage.disabled = true;
  mic.addEventListener("click", () => {
    status.textContent = "Voice input is unavailable in this browser. Type your question or try Chrome.";
    field.focus();
  });
}
