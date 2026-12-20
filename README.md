# PatternPilot

PatternPilot helps students and beginner developers spot, choose, and understand software design patterns using plain-English explanations, everyday analogies, UML diagrams, and a clean public REST API.

## Features

- **Home (`/`)**: Beginner-friendly introduction with the kitchen-recipe analogy, 3-step overview, and category breakdown (Creational, Structural, Behavioral).
- **Try It (`/app`)**:
  - **I have code**: Paste Python, Java, JavaScript, or C++ code to identify the design pattern with a confidence bar, plain-English explanation, and UML diagram.
  - **I have a problem**: Describe what you are building in normal English to get recommended pattern(s), when *not* to use them, and copyable example code.
  - **Messy code**: Find anti-patterns with severity levels (`low`, `medium`, `high`), then refactor side by side with a cleaner version.
  - **Try an example**: Load ready-made Singleton, Observer, Factory, or messy code samples in one click.
- **API Docs (`/docs`)**: Clear documentation with left sidebar, cURL / JavaScript / Python tabs, error tables, and a live OpenAPI 3.1 file at `/api/v1/openapi.json`.
- **Patterns (`/patterns`)**: Searchable catalog of all 23 classic Gang of Four design patterns grouped by Creational (purple), Structural (blue), and Behavioral (orange).
- **Light & Dark Mode**: Friendly light theme by default with a smooth dark mode toggle.

## Get a Free Gemini API Key

1. Open [Google AI Studio](https://aistudio.google.com/apikey).
2. Sign in with your Google account.
3. Click **Create API key** and copy your key.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env.local` file in the project root (copy from `.env.example`):
   ```bash
   cp .env.example .env.local
   ```

3. Fill in your environment variables inside `.env.local`:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   API_KEYS=pp_key_1,pp_key_2
   DEMO_API_KEY=pp_key_1
   APP_URL=http://localhost:3000
   ```
   - `GEMINI_API_KEY`: Used only on the server to call Gemini.
   - `API_KEYS`: Comma-separated list of valid `x-api-key` values for external apps.
   - `DEMO_API_KEY`: Optional internal server-side key so the web UI works without visitors typing a key.
   - `APP_URL`: Base URL shown in the OpenAPI JSON spec.

4. Start the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

> Never commit `.env.local` to Git. `.env*` is already listed in `.gitignore` while `.env.example` stays checked in as a template.

## Deploying on Vercel (Free Tier)

1. Push this project to a GitHub repository.
2. Go to [Vercel](https://vercel.com/) and click **Add New → Project**.
3. Import your repository.
4. Under **Settings → Environment Variables**, add:
   - `GEMINI_API_KEY`
   - `API_KEYS` (e.g. `pp_key_1,pp_key_2`)
   - `DEMO_API_KEY`
   - `APP_URL` (your deployed `https://...vercel.app` URL)
5. Click **Deploy**.

Note: In serverless deployments, the in-memory rate limiter resets when a function cold-starts. For multi-instance production rate limiting, swap `rateBuckets` in `server.ts` for a shared store like Redis or Upstash.

## Public API Examples (cURL)

### Public endpoints (no key needed)

```bash
# Health check
curl http://localhost:3000/api/v1/health

# All 23 Gang of Four patterns
curl http://localhost:3000/api/v1/patterns

# Machine-readable OpenAPI spec
curl http://localhost:3000/api/v1/openapi.json
```

### Protected endpoints (`x-api-key` required, 20 req/min limit)

```bash
# Missing key -> 401
curl -X POST http://localhost:3000/api/v1/identify \
  -H "Content-Type: application/json" \
  -d '{"code":"class A: pass","language":"Python"}'

# Wrong key -> 403
curl -X POST http://localhost:3000/api/v1/identify \
  -H "Content-Type: application/json" \
  -H "x-api-key: wrong_key" \
  -d '{"code":"class A: pass","language":"Python"}'

# Identify a pattern -> 200
curl -X POST http://localhost:3000/api/v1/identify \
  -H "Content-Type: application/json" \
  -H "x-api-key: pp_key_1" \
  -d '{"code":"class Config:\n    _inst = None\n    def __new__(cls):\n        if not cls._inst:\n            cls._inst = super().__new__(cls)\n        return cls._inst","language":"Python"}'

# Recommend a pattern -> 200
curl -X POST http://localhost:3000/api/v1/recommend \
  -H "Content-Type: application/json" \
  -H "x-api-key: pp_key_1" \
  -d '{"problem":"Notify email, SMS, and push channels when an order ships.","language":"JavaScript"}'

# Detect anti-patterns -> 200
curl -X POST http://localhost:3000/api/v1/antipatterns \
  -H "Content-Type: application/json" \
  -H "x-api-key: pp_key_1" \
  -d '{"code":"function f(a,b){ if(a){ if(b){ return 1; } } return 0; }","language":"JavaScript"}'

# Refactor code -> 200
curl -X POST http://localhost:3000/api/v1/refactor \
  -H "Content-Type: application/json" \
  -H "x-api-key: pp_key_1" \
  -d '{"code":"function price(t,p){ if(t==\"vip\") return p*0.8; return p; }","language":"JavaScript","pattern":"Strategy"}'
```

All error responses use one consistent JSON format:

```json
{
  "error": {
    "code": "MISSING_API_KEY",
    "message": "Please include your API key in the \"x-api-key\" header."
  }
}
```
