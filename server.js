require("dotenv").config();

const express = require("express");
const { rateLimit } = require("express-rate-limit");
const helmet = require("helmet");
const path = require("path");

const app = express();
const port = Number(process.env.PORT) || 3000;
const maxMessages = 12;
const maxMessageLength = 2000;

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    hsts: process.env.NODE_ENV === "production",
  })
);

app.use((req, res, next) => {
  if (
    process.env.NODE_ENV === "production" &&
    !req.secure &&
    req.get("x-forwarded-proto") !== "https"
  ) {
    return res.status(426).json({ error: "HTTPS is required." });
  }
  next();
});

app.use(express.json({ limit: "32kb" }));

const chatRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many requests. Please wait a little before trying again." },
});

app.post("/api/chat", chatRateLimit, async (req, res) => {
  const { messages } = req.body || {};
  if (
    !Array.isArray(messages) ||
    messages.length === 0 ||
    messages.length > maxMessages ||
    messages[messages.length - 1]?.role !== "user" ||
    messages.some(
      (message) =>
        !message ||
        !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string" ||
        message.content.trim().length === 0 ||
        message.content.length > maxMessageLength
    )
  ) {
    return res.status(400).json({ error: "Please send a valid message." });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "AI mode is not configured yet. Add an OpenRouter API key on the server.",
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are a friendly, helpful chatbot. Be clear and concise. Do not request unnecessary personal information.",
          },
          ...messages,
        ],
      }),
      signal: controller.signal,
    });

    if (!upstream.ok) {
      console.error(`OpenRouter request failed with status ${upstream.status}.`);
      return res.status(502).json({
        error: "The AI service could not complete your request. Please try again.",
      });
    }

    const data = await upstream.json();
    const reply = data.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      console.error("OpenRouter returned an empty or invalid response.");
      return res.status(502).json({
        error: "The AI service returned an unexpected response. Please try again.",
      });
    }

    return res.json({ reply: reply.trim() });
  } catch (error) {
    if (error.name === "AbortError") {
      return res.status(504).json({ error: "The AI request timed out. Please try again." });
    }
    console.error("Unable to reach OpenRouter:", error.message);
    return res.status(502).json({
      error: "Could not reach the AI service. Check your connection and try again.",
    });
  } finally {
    clearTimeout(timeout);
  }
});

app.use(express.static(path.join(__dirname, "public")));

app.use((error, req, res, next) => {
  if (error.type === "entity.too.large") {
    return res.status(413).json({ error: "The request is too large." });
  }
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ error: "Please send valid JSON." });
  }
  console.error("Request processing failed:", error.message);
  return res.status(500).json({ error: "Something went wrong. Please try again." });
});

app.listen(port, () => {
  console.log(`AI ChatBot is running at http://localhost:${port}`);
});
