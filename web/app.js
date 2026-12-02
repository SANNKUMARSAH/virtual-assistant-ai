const form = document.querySelector("#ask");
const field = document.querySelector("#command");
const send = form.querySelector('[type="submit"]');
const reply = document.querySelector("#reply");
const link = document.querySelector("#result-link");
const read = document.querySelector("#read");
const mic = document.querySelector("#mic");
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

showNotes(readNotes());

form.addEventListener("submit", async (event) => {
  event.preventDefault();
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
      reply.textContent = result.message || "Could not process the command.";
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
    reply.textContent = result.message;
    if (result.url) {
      link.href = result.url;
      link.hidden = false;
    }
    read.hidden = !("speechSynthesis" in window);
  } catch {
    reply.textContent = "Could not process the command. Please try again.";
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

read.addEventListener("click", () => {
  speechSynthesis.cancel();
  speechSynthesis.speak(new SpeechSynthesisUtterance(reply.textContent));
});

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (Recognition) {
  mic.hidden = false;
  const recognition = new Recognition();
  recognition.lang = "en-IN";
  mic.addEventListener("click", () => {
    try {
      recognition.start();
      mic.disabled = true;
      reply.textContent = "Listening…";
    } catch {
      reply.textContent = "Microphone unavailable. You can type your command.";
    }
  });
  recognition.onresult = (event) => {
    field.value = event.results[0][0].transcript.replace(/[.!?]+$/, "");
    form.requestSubmit();
  };
  recognition.onerror = () => {
    reply.textContent = "Voice input failed. Check microphone permission or type your command.";
  };
  recognition.onend = () => { mic.disabled = false; };
}
