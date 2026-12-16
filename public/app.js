const form = document.querySelector("#chat-form");
const input = document.querySelector("#message-input");
const messageList = document.querySelector("#message-list");
const statusMessage = document.querySelector("#status-message");
const privacyNote = document.querySelector("#privacy-note");
const sendButton = document.querySelector(".send-button");
const clearButton = document.querySelector("#clear-button");
const themeToggle = document.querySelector("#theme-toggle");
const modeInputs = document.querySelectorAll('input[name="mode"]');

const intents = [
  {
    match: /\b(hello|hi|hey|good morning|good afternoon)\b/i,
    reply: "Hello! What can I help you with today?",
  },
  {
    match: /\b(how are you|how's it going|how are things)\b/i,
    reply: "I'm doing well, thanks for asking! How can I help?",
  },
  {
    match: /\b(bye|goodbye|see you|farewell)\b/i,
    reply: "Goodbye! It was nice chatting with you.",
  },
  {
    match: /\b(thank you|thanks|thx)\b/i,
    reply: "You're welcome! Let me know if there's anything else I can help with.",
  },
  {
    match: /\b(help|what can you do|options)\b/i,
    reply:
      "I can respond to greetings, check-ins, goodbyes, thanks, and help requests. Switch to AI mode for open-ended questions.",
  },
  {
    match: /\b(who are you|your name|what are you)\b/i,
    reply: "I'm AI ChatBot. In Intents mode I use built-in replies; AI mode connects to an AI service.",
  },
];

const conversation = [];
let isSending = false;

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const nextTheme = theme === "dark" ? "light" : "dark";
  themeToggle.setAttribute("aria-label", `Switch to ${nextTheme} mode`);
  themeToggle.title = `Switch to ${nextTheme} mode`;
}

const savedTheme = localStorage.getItem("ai-chatbot-theme");
const initialTheme =
  savedTheme === "light" || savedTheme === "dark"
    ? savedTheme
    : window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
applyTheme(initialTheme);

themeToggle.addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(theme);
  localStorage.setItem("ai-chatbot-theme", theme);
});

function getMode() {
  return document.querySelector('input[name="mode"]:checked').value;
}

function addMessage(role, text, { typing = false } = {}) {
  const article = document.createElement("article");
  article.className = `message ${role === "user" ? "user-message" : "assistant-message"}`;
  if (typing) article.classList.add("typing");

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.setAttribute("aria-hidden", "true");
  if (role === "user") {
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    const head = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    head.setAttribute("cx", "12");
    head.setAttribute("cy", "8");
    head.setAttribute("r", "3.5");
    const shoulders = document.createElementNS("http://www.w3.org/2000/svg", "path");
    shoulders.setAttribute("d", "M5.5 20a6.5 6.5 0 0 1 13 0");
    icon.append(head, shoulders);
    avatar.append(icon);
  } else {
    avatar.textContent = "✦";
  }

  const content = document.createElement("div");
  content.className = "message-content";

  const sender = document.createElement("span");
  sender.className = "message-sender";
  sender.textContent = role === "user" ? "You" : "AI ChatBot";

  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  content.append(sender, paragraph);
  article.append(avatar, content);
  messageList.append(article);
  messageList.scrollTop = messageList.scrollHeight;
  return article;
}

function findIntentReply(text) {
  return intents.find((intent) => intent.match.test(text))?.reply;
}

async function requestAiReply() {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: conversation.slice(-12) }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "The request failed. Please try again.");
  }
  if (typeof data.reply !== "string" || !data.reply.trim()) {
    throw new Error("The AI service returned an unexpected response.");
  }
  return data.reply;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text || isSending) return;

  statusMessage.textContent = "";
  addMessage("user", text);
  input.value = "";
  input.style.height = "auto";

  if (getMode() === "intents") {
    addMessage(
      "assistant",
      findIntentReply(text) ||
        "I don't have a built-in reply for that yet. Switch to AI mode for open-ended questions."
    );
    return;
  }

  conversation.push({ role: "user", content: text });
  isSending = true;
  sendButton.disabled = true;
  const typingIndicator = addMessage("assistant", "Thinking...", { typing: true });

  try {
    const reply = await requestAiReply();
    conversation.push({ role: "assistant", content: reply });
    typingIndicator.remove();
    addMessage("assistant", reply);
  } catch (error) {
    typingIndicator.remove();
    statusMessage.textContent = error.message;
    conversation.pop();
  } finally {
    isSending = false;
    sendButton.disabled = false;
    input.focus();
  }
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
});

modeInputs.forEach((modeInput) => {
  modeInput.addEventListener("change", () => {
    privacyNote.textContent =
      getMode() === "llm"
        ? "AI mode: your messages are sent to OpenRouter to generate replies. Avoid sharing sensitive personal information."
        : "Intents mode: messages stay in this browser and are matched to built-in replies.";
    statusMessage.textContent = "";
  });
});

clearButton.addEventListener("click", () => {
  if (isSending) return;
  messageList.replaceChildren();
  conversation.length = 0;
  statusMessage.textContent = "";
  addMessage("assistant", "Chat cleared. What would you like to talk about?");
  input.focus();
});
