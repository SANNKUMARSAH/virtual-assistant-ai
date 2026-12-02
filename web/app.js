const form = document.querySelector("#ask");
const field = document.querySelector("#command");
const send = form.querySelector('[type="submit"]');
const reply = document.querySelector("#reply");
const link = document.querySelector("#result-link");
const read = document.querySelector("#read");
const mic = document.querySelector("#mic");
const voiceLanguage = document.querySelector("#voice-language");
const canSpeak = "speechSynthesis" in window;

function speakReply() {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(reply.textContent);
  utterance.lang = /[\u0900-\u097f]/u.test(reply.textContent) ? "hi-IN" : "en-IN";
  speechSynthesis.speak(utterance);
}

function showReply(message, spoken) {
  reply.textContent = message;
  read.hidden = !canSpeak;
  if (spoken) speakReply();
}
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
  link.hidden = true;
  read.hidden = true;
  reply.textContent = "Working on it…";
  try {
    const response = await fetch("/api/command", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const result = await response.json();
    if (!response.ok) {
      showReply(result.message || "Could not process the command.", spoken);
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
    showReply(result.message, spoken);
    if (result.url) {
      link.href = result.url;
      link.hidden = false;
    }
  } catch {
    showReply("Could not process the command. Please try again.", spoken);
  } finally {
    send.disabled = false;
  }
});

document.querySelectorAll("[data-command]").forEach((button) => {
  button.addEventListener("click", () => {
    field.value = button.dataset.command;
    if (field.value === "note ") field.focus();
    else form.requestSubmit();
  });
});

read.addEventListener("click", speakReply);

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (Recognition) {
  const recognition = new Recognition();
  let receivedResult = false;
  let failed = false;
  mic.addEventListener("click", () => {
    if (send.disabled) return;
    if (canSpeak) speechSynthesis.cancel();
    receivedResult = false;
    failed = false;
    recognition.lang = voiceLanguage.value;
    try {
      recognition.start();
      mic.disabled = true;
      mic.textContent = "Listening…";
      link.hidden = true;
      read.hidden = true;
      reply.textContent = "Listening… ask your question.";
    } catch {
      showReply("Microphone unavailable. You can type your question.", false);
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
    showReply(message, false);
  };
  recognition.onend = () => {
    mic.disabled = false;
    mic.textContent = "🎙 Use mic";
    if (!receivedResult && !failed) showReply("No speech heard. Tap Use mic to try again.", false);
  };
} else {
  voiceLanguage.disabled = true;
  mic.addEventListener("click", () => {
    showReply("Voice input is unavailable in this browser. Type your question or try Chrome.", false);
    field.focus();
  });
}
