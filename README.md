# AI ChatBot

## Project description

AI ChatBot is a small, responsive web application for chatting with an assistant. It offers built-in, intent-based replies that run in the browser and an optional AI mode that sends conversation messages to an OpenRouter language model through a Node.js server.

## Technologies used

- HTML5, CSS3, and browser JavaScript (no frontend framework)
- Node.js 18+ and Express
- OpenRouter Chat Completions API
- `dotenv` for server-side environment configuration
- Helmet for HTTP security headers and Content Security Policy
- `express-rate-limit` for chat endpoint request limits

## Installation and configuration

1. Install Node.js 18 or newer.
2. From the project root, install dependencies:

   ```sh
   npm install
   ```

3. Create a `.env` file in the project root and configure your OpenRouter key and, optionally, the model and port:

   ```dotenv
   OPENROUTER_API_KEY=your_openrouter_api_key
   OPENROUTER_MODEL=openai/gpt-4o-mini
   PORT=3000
   NODE_ENV=development
   ```

   Keep the real API key private. `.env` is ignored by Git; do not put the key in frontend files or commit it to a repository.

4. Start the server:

   ```sh
   npm start
   ```

5. Open [http://localhost:3000](http://localhost:3000). Intents mode works without an API key. AI mode requires a valid server-side OpenRouter key.

For development, run `npm run dev` to restart the server when server files change.

## Deploying to Render

The included `render.yaml` configures a Render web service. In Render, create a new Blueprint from this repository and set `OPENROUTER_API_KEY` in the service's environment variables. Keep the key private; Intents mode works without it, while AI mode requires it.

## Application features

- Responsive chat interface with light and dark themes; remembers the selected theme.
- Switch between local Intents mode and OpenRouter AI mode.
- Six built-in intents: greeting, check-in, goodbye, thanks, help, and bot identity, plus an unmatched-message fallback.
- Conversation shown in the chat window, typing indicator, Enter-to-send, and clear-chat control.
- AI mode sends up to the latest 12 conversation messages to the server.
- Server-side message validation, request-size limits, timeouts, and user-friendly API error handling.
- No webcam access or account/profile collection.

## Security and privacy considerations

- The OpenRouter API key is read by the server from `OPENROUTER_API_KEY`; it is never sent to the browser.
- In Intents mode, messages are matched locally and are not sent to an AI service. In AI mode, the current conversation context is sent through this server to OpenRouter for a response. Avoid sharing sensitive or identifying information, and review OpenRouter's privacy and data-retention terms.
- The app does not request webcam permission, collect account details, or store chat history on the server. The selected theme is saved in browser local storage.
- The server validates chat input, limits requests to 20 per client IP per 15 minutes, applies Helmet security headers, and times out slow AI requests.
- For deployment, use an HTTPS-enabled host or reverse proxy and set `NODE_ENV=production`. The app rejects non-HTTPS production requests and enables HSTS. Ensure the proxy is configured correctly before enabling Express proxy trust.
- Use a private server environment variable for the API key. If a key has been exposed, revoke it and create a replacement.

## Known limitations

- Intents mode uses simple keyword/regular-expression matching; it does not understand paraphrases reliably and has a fixed set of responses.
- Conversation messages are held in page memory, not persisted. Reloading or clearing the chat removes them. Only the theme choice persists locally.
- AI mode requires internet access, an OpenRouter account/key, and a model available to that account; provider limits or outages may interrupt replies.
- The 20-request rate limit is in-memory and per server process, so it resets on restart and is not shared across multiple server instances.
- Local development uses HTTP on localhost. Production HTTPS must be provided by the deployment platform or reverse proxy.

## AI tools and coding assistants used

- GitHub Copilot in VS Code was used as the AI coding assistant to help create and refine the application and this documentation.
- OpenRouter provides the optional runtime LLM integration; the configured model is selected with `OPENROUTER_MODEL`.
