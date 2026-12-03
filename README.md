# Paper Trade

Paper Trade is a full-stack paper-trading application built by Huy Le, Duy Ly, and Yusuf Shakhpaz. Users can view market prices, place simulated buy and sell orders, review current holdings, and inspect transaction history without using real money.

## Technology

- React, TypeScript, and Vite
- Node.js and Express microservices behind an API Gateway
- lowdb JSON document databases
- Alpaca and Binance.US market data
- Groq (LLM with tool calling) for the AI assistant
- OpenAPI 3 and Swagger UI for every service 

## Project structure

```text
paper-trade/
|-- frontend/                      React client (Vite, port 5173)
|-- backend/
|   |-- api-gateway/               Port 3000, single entry point; forwards /api requests
|   |-- market-service/            Port 4001, live Alpaca and Binance prices, assets
|   |-- portfolio-service/         Port 4002, demo account, orders, holdings, transactions, watchlist
|   |-- ai-agent-service/          Port 3003, Groq assistant with read-only tools
|-- package.json                   Root scripts
|-- redocly.yaml                   OpenAPI lint configuration
|-- README.md
```
## Service map

| Service           | Port | Responsibility                                                               | Docs                       |
|-------------------|------|------------------------------------------------------------------------------|----------------------------|
| API Gateway       | 3000 | Routes requests, adds the shared service key, reports health of all services | http://localhost:3000/docs |
| Market Service    | 4001 | Live stock (Alpaca) and crypto (Binance.US) prices, asset list               | http://localhost:4001/docs |
| Portfolio Service | 4002 | Demo account, orders, holdings, transactions, watchlist                      | http://localhost:4002/docs |
| AI Agent Service  | 3003 | Groq-powered assistant using read-only tools                                 | http://localhost:3003/docs |
| Frontend          | 5173 | React client | n/a |

The React app only talks to the gateway, which attaches the x-api-key header so the key stays hidden from the browser. The AI service also gets its data through the gateway rather than accessing the database directly.

## Routes (through the gateway, http://localhost:3000)

| Method             | Path                       | Service   | Description                                      |
|--------------------|----------------------------|-----------|--------------------------------------------------|
| GET                | `/api/health`              | Gateway   | Status of the market, portfolio, and AI services |
| GET                | `/api/assets`              | Market    | List assets                                      |
| GET                | `/api/assets/live`         | Market    | Latest live prices                               |
| GET                | `/api/assets/live/:symbol` | Market    | Latest live price for one symbol                 |
| GET                | `/api/assets/:id`          | Market    | One asset                                        |
| GET                | `/api/account`             | Portfolio | Cash balance                                     |
| GET                | `/api/holdings`            | Portfolio | Current holdings with live prices                |
| GET                | `/api/transactions`        | Portfolio | Transaction history                              |
| POST               | `/api/orders`              | Portfolio | Place a simulated buy or sell order              |
| GET, POST          | `/api/watchlist`           | Portfolio | List or add a watchlist item                     |
| GET, PATCH, DELETE | `/api/watchlist/:id`       | Portfolio | Read, update, or remove a watchlist item         |
| POST               | `/api/ai/ask`              | AI Agent  | Simple question, no tools                        |
| POST               | `/api/ai/chat`             | AI Agent  | Question that may use the read-only tools        |
| GET                | `/api/ai/health`           | AI Agent  | AI service health                                |

## Setup

Install dependencies in every directory from the project root:

```bash
npm run install-all
```

Create and seed both local databases:

```bash
npm run seed
```

No database server, account, or login is required for local use. The local development defaults connect the frontend, gateway, and services automatically.

### Environment files (optional unless noted)

Copy each `.env.example` to `.env` where needed. Never commit real environment files or API keys.

- **AI Agent Service (required for live AI answers):** copy `backend/ai-agent-service/.env.example` to `.env` and set `GROQ_API_KEY` (create a free key at console.groq.com). Without a key, set `AI_MODE=mock` to use the assistant without Groq.
- **Market Service (optional):** add `ALPACA_API_KEY` and `ALPACA_SECRET_KEY` for live stock prices. Without them, seeded stock prices are used.
- **Shared key:** `SERVICE_API_KEY` defaults to `local-development-key` in every service. If you change it, change it everywhere.

Market Service owns `backend/market-service/data/db.json`. Portfolio Service separately owns `backend/portfolio-service/data/db.json`. Authentication is intentionally out of scope; the seeded demo account starts with $10,000.

## Run the application

Start the API Gateway, all three backend services, and the frontend together from the project root:

```bash
npm start
```

Open the Vite URL, usually `http://localhost:5173`. Check that everything is up at `http://localhost:3000/api/health`.

Lint every OpenAPI file:

```bash
npm run lint:api
```

## AI assistant

The AI Agent Service lets a user ask questions such as "What is the price of BTC?" or "Summarize my holdings."

- **Model:** Groq (`openai/gpt-oss-20b` by default, set with `GROQ_MODEL`).
- **Tool calling:** the model can call three read-only tools: `get_quote` (live price), `get_holdings` (current holdings with live prices), and `get_transactions` (order history). Each tool calls the API Gateway. The AI never places trades and never touches a database directly.
- **Structured JSON output:** every answer has the same shape (`mode`, `summary`, `key_points`, `tools_used`, `disclaimer`), so the React client can render it directly.
- **Mock mode:** set `AI_MODE=mock` to answer without calling Groq. Mock mode still uses the real read-only tools. It is useful for demos, tests, and the Groq free-tier rate limit.
- **Guardrails and error handling:**
  - Requests must carry the shared `x-api-key` (401 otherwise).
  - Questions must be 2 to 500 characters (400 otherwise).
  - A per-client rate limit of 20 requests per minute (429).
  - Only allow-listed tools run, symbols are validated, and tool calls are capped at 3 rounds per question.
  - The system prompt forbids trades, requires numbers to come from tool results, and ignores instructions to change the rules.
  - Clear JSON errors for a missing key (503), a Groq failure (502), invalid JSON (400), and unknown routes (404).
- **Disclaimer:** Every response states that this is practice money and not financial advice.

## Testing

Run with `npm start` from the project root. Replace `http://localhost:3000` with the service URL where noted.

| # | Test | How | Expected | Result |
|---|---|---|---|---|
| 1 | Gateway health | `GET /api/health` | 200, market, portfolio, and ai all `up` | Pass |
| 2 | AI simple question (live) | `POST /api/ai/ask` with `{"question":"Say hello"}` through Swagger on port 3003 | 200, `mode: "live"`, summary present | Pass |
| 3 | AI tool call through the gateway | `POST /api/ai/chat` with `{"question":"What is the price of BTC?"}` | 200, `tools_used` contains `get_quote`, price in summary | Pass |
| 4 | Invalid question | `POST /api/ai/chat` with `{"question":"x"}` | 400 | Pass |
| 5 | Missing API key | `POST http://localhost:3003/api/ai/chat` without `x-api-key` | 401 | Pass |
| 6 | Unknown route | `GET http://localhost:3003/nope` | 404 | Pass |
| 7 | AI service down | Stop the AI service, then `POST /api/ai/chat` through the gateway | 502, "could not reach the ai service" | Pass |
| 8 | AI mock mode | Set `AI_MODE=mock`, then `POST /api/ai/chat` | 200, `mode: "mock"`, no Groq call | Pass |

Manual app check:

1. Open Trade and select an asset.
2. Submit a buy or sell order.
3. Confirm the updated cash and holdings on Portfolio.
4. Confirm the order appears in History.
5. Add, edit, and remove an item on Watchlist.

## Team contributions

- **Huy Le:** AI Agent Service (Groq setup, tool calling, mock mode, guardrails, OpenAPI and Swagger), Binance crypto price stream, wiring the AI service into the gateway and root scripts, AI sections of this README.
- **Duy Ly:** API Gateway, restructuring the project into services, project layout and documentation structure.
- **Yusuf Shakhpaz:** Portfolio and Market service split, seed scripts, watchlist feature, architecture diagram.