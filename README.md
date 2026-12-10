# Paper Trade

## Overview

<img src="docs/diagrams/paper-trade-logo.png" alt="Paper Trade PT logo" width="80" height="80">

**Group 7 · Paper Trade** (M340 in Phase I)

Huy Le, Duy Ly, and Yusuf Shakhpaz · TCSS 460, Autumn 2026

Paper Trade gives beginner investors and students a simulated account for practicing stock and cryptocurrency trades. Users can browse market prices, place paper orders, and see how those orders affect cash, holdings, and profit or loss.

The Phase III submission ZIP includes the demo video at `docs/M340_demo.mp4` and the slides at `docs/M340_slides.pdf`.

### Final feature status

| Phase II feature | Priority in Phase II | Status | Phase III behavior |
| --- | --- | --- | --- |
| Authentication | MVP | Deferred | Phase III uses a shared, seeded demo account so the app runs locally without Supabase, registration, or a login. |
| Browse live assets | MVP | Implemented | Browse 20 stocks and cryptocurrencies and open a chart for a ticker. The Market Service uses Alpaca for stocks and Binance.US for crypto, with saved or seeded prices available. |
| Place paper trades | MVP | Implemented | Buy or sell from the demo account. The Portfolio Service validates the order and chooses the execution price from server-side market data. |
| Portfolio and history | MVP | Implemented | See cash, account value, holdings, average cost, unrealized P&L, and a record of completed trades. |
| Watchlist | Secondary | Implemented | Add, view, edit, and remove assets with a target price and optional notes. |
| Portfolio snapshots | Secondary | Deferred | Historical account-value tracking was deferred so the team could complete watchlist CRUD and the trading workflow. |
| AI portfolio summary | Optional | Implemented | Groq uses read-only quote, holdings, and transaction tools. The assistant shows the answer, tool names and arguments, and links to the assets returned by those tools. |

### Phase II feedback response

| Phase II feedback | Response and evidence |
| --- | --- |
| Give us a way to run the full flow, such as a demo account or a local setup. Without your Supabase project, only the login page and live crypto prices could be tested. | Done. Phase III runs locally with no Supabase, registration, or login. It uses a shared seeded demo account (`demo-user`, $10,000). Run `npm run install-all`, `npm run seed`, and `npm start`. See Setup and Run. |
| Move the AI summary into the MVP, since Phase III requires an AI agent with tools. Groq is the easiest provider. | Done. The AI Assistant is implemented with Groq and three read-only tools (`get_quote`, `get_holdings`, `get_transactions`), with mock mode as a fallback. See the AI Agent section. |
| Sprint 1 and Sprint 2: Make the repository public or invite the instructor. | Done. The repository is public, so the instructor can review all commits. |
| Sprint 1: Finish the gateway and data-service split early in Sprint 2. | Done. The gateway (3000), Market (4001), and Portfolio (4002) are separate services, each with its own lowdb store. See Architecture. |
| Sprint 1: Add root `install-all`, `start`, and seed scripts. | Done. `npm run install-all`, `npm run seed`, and `npm start` work from the repository root. See Setup and Run. |
| Sprint 1: AI tools should call the trading service through the gateway with `x-api-key`, not the database. | Done. The AI tools call Market and Portfolio through the gateway, which adds the service key. See the AI Agent table. |
| Sprint 2: Document the CRUD and 502 tests, and make sure the full CRUD cycle works on one resource. | Done. The watchlist covers create, read, update, delete, and the 404 after delete, and the AI-outage `502` test is documented. See Testing. |

## Architecture

| Component | Port | Responsibility | Data owned | Calls | Owner |
| --- | --- | --- | --- | --- | --- |
| React frontend | 5173 | Render trading, portfolio, watchlist, history, and assistant workflows | No database | API Gateway for app data and TradingView for the embedded chart | Shared |
| API Gateway | 3000 | Route public requests, attach the internal key, and aggregate service health | No database | Market, Portfolio, AI Agent | Duy Ly, with AI routes added by Huy Le |
| Market Service | 4001 | Serve the asset catalog and current or saved prices | Assets and last saved prices in its own lowdb | Alpaca and Binance.US market streams | Duy Ly (initial split) and Yusuf Shakhpaz, with Binance.US integration by Huy Le |
| Portfolio Service | 4002 | Manage simulated orders, account state, and the watchlist | Accounts, holdings, transactions, and watchlist in its own lowdb | Market Service via HTTP with the internal key | Duy Ly (initial split) and Yusuf Shakhpaz (orders, watchlist) |
| AI Agent Service | 3003 | Answer paper-trading questions using read-only tools | No database | Groq, and Market or Portfolio via the gateway | Huy Le |

### Microservices architecture

![Paper Trade architecture showing React, the gateway, three services and their ports, the separate Market and Portfolio databases, and the external providers.](docs/diagrams/architecture.png)

### AI agent sequence

![Live BTC quote sequence from React through the gateway and AI Agent to Groq, with the quote tool calling Market through the gateway and the final answer returning through the gateway.](docs/diagrams/ai-sequence.png)

## Data

Market and Portfolio own independent lowdb files. Store modules handle persistence inside each service. Portfolio verifies an asset through the Market API and stores the asset ID alongside the fields needed to show a holding, transaction, or watchlist entry. Portfolio records reference the seeded account via `user_id`.

| Service | Entity | Key fields | Example records |
| --- | --- | --- | --- |
| Market | Assets | `id`, `symbol`, `asset_type`, `last_price`, `last_price_at` | Seeded examples include `1 / AAPL / STOCK / $352.27`, `4 / MSFT / STOCK / $457.89`, and `13 / BTC / CRYPTO / $91,000`. Feed updates can replace these prices. |
| Portfolio | Accounts | `user_id`, `cash_balance`, `created_at` | The single seeded account is `demo-user / $10,000`. |
| Portfolio | Holdings | `id`, `user_id`, `asset_id`, `quantity`, `average_cost` | Buying one AAPL and one MSFT at the example prices would create `demo-user / 1 / 1 / $352.27` and `demo-user / 4 / 1 / $457.89`. |
| Portfolio | Transactions | `id`, `user_id`, `asset_id`, `type`, `quantity`, `price_per_unit`, `total_amount`, `realized_pnl` | Example orders are `BUY / asset 1 / 1 / $352.27` and `BUY / asset 4 / 1 / $457.89`. Both start with a null realized P&L. |
| Portfolio | Watchlist | `id`, `user_id`, `asset_id`, `target_price`, `notes` | Seeded examples are `demo-user / AAPL / $250` and `demo-user / BTC / $100,000`. |

Market uses lowdb for its small fixed catalog and last known prices. Portfolio uses lowdb so a grader can seed and exercise trades and watchlist CRUD without a database server. Portfolio processes one write at a time and exposes the new cash, holdings, and transaction history after the write completes. In production, each service could use its own hosted PostgreSQL database, with database transactions protecting orders across Portfolio instances.

## API

| Method | Public route | Service | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Gateway | Aggregate health of the three services |
| GET | `/api/assets`, `/api/assets/:id` | Market | List assets or retrieve an asset by ID |
| GET | `/api/assets/live`, `/api/assets/live/:symbol` | Market | Retrieve current or last known prices |
| GET | `/api/account`, `/api/holdings`, `/api/transactions` | Portfolio | Retrieve cash, current positions, or order history |
| POST | `/api/orders` | Portfolio | Execute a simulated buy or sell |
| GET, POST | `/api/watchlist` | Portfolio | List or add a watchlist item |
| GET, PATCH, DELETE | `/api/watchlist/:id` | Portfolio | Read, update, or remove an item |
| GET | `/api/ai/health` | AI Agent | Report AI service health and mode |
| POST | `/api/ai/ask` | AI Agent | Answer a short question without tools |
| POST | `/api/ai/chat` | AI Agent | Answer a question with read-only tools when needed |

Swagger UI runs at [Gateway](http://localhost:3000/docs), [Market](http://localhost:4001/docs), [Portfolio](http://localhost:4002/docs), and [AI Agent](http://localhost:3003/docs).

For an order, Portfolio calls Market for the asset and latest price, then writes the cash, holdings, and order history to its own store. The AI Agent calls the gateway for tool data, and the gateway adds the service key before forwarding that request to Market or Portfolio.

Invalid request bodies produce JSON `400` responses. If Market is unavailable during an order or watchlist create, Portfolio returns `503`. Requests to a stopped service get a gateway `502`, and gateway health reports which service is down.

The `npm run lint:api` validation process passed for all four specifications on December 7, 2026. According to Redocly, "Your API descriptions are valid" with **no errors and 21 warnings**. The warnings are stylistic issues regarding localhost server URLs, no license URLs or tag descriptions, and the lack of 4XX response in the health route. The Gateway specification contains the three AI routes and AI response schemas.

## AI Agent

The assistant helps users interpret their simulated holdings and trades or check a ticker price. The Groq model is configurable through `GROQ_MODEL` and defaults to `openai/gpt-oss-20b`. The same UI works against mock mode without a Groq key.

| Tool | Purpose | Arguments | Service reached through the gateway |
| --- | --- | --- | --- |
| `get_quote` | Retrieve a ticker and its latest available quote | `symbol` string, such as `"AAPL"` | Market, `GET /api/assets/live/:symbol` |
| `get_holdings` | Retrieve the demo account's open positions | None | Portfolio, `GET /api/holdings` |
| `get_transactions` | Retrieve the demo account's completed orders | None | Portfolio, `GET /api/transactions` |

| Response field | Type | Contents |
| --- | --- | --- |
| `mode` | String | `live` or `mock` |
| `summary` | String | Answer in plain language |
| `key_points` | Array of strings | Optional detail bullets |
| `tools_used` | Array of strings | Tool names in execution order |
| `toolsUsed` | Array of objects | Each tool call with its name and arguments |
| `symbols` | Array of strings | Tickers taken from the tool results |
| `aiGenerated` | Boolean | True for live Groq answers and false for mock responses |
| `disclaimer` | String | Practice-money and financial-advice notice |

For “What is the price of BTC?” an example trace is `"toolsUsed": [{"tool":"get_quote","args":{"symbol":"BTC"}}]`. The tool looks up `BTC` in Market and returns the price and timestamp. React labels live and mock answers, shows the trace, and links to the ticker’s Trade view.

The service limits questions to 2–500 characters and applies a 20-request-per-minute limit per observed client IP. It allows only the three read-only tools, with at most three tool rounds and five calls per answer. Tool requests time out after five seconds, Groq calls after ten seconds, and a full live chat request after 25 seconds. The service validates the summary and bullet list before returning an answer. It returns `429` for rate limits and a friendly `503` for provider errors, timeouts, or invalid answers. The system prompt tells the model to use tool results for account and market facts.

Market values can be stale and the model can misread or overstate tool results. Compare its answer to the Portfolio or Trade view for the underlying figures. Live mode sends questions and relevant tool results to Groq. Keep personal or real account details out of prompts and treat the output as practice guidance.

## Setup and Run

Install **Node.js 24 or newer** and npm. Run the following from the repository root.

```sh
npm run install-all
```

For a run with zero credentials, start with the local defaults. The AI service starts in mock mode when it has no Groq key. The table lists the example files if you need to override those defaults.

| Example file | Settings |
| --- | --- |
| [`frontend/.env.example`](frontend/.env.example) | `VITE_API_URL=http://localhost:3000` |
| [`backend/api-gateway/.env.example`](backend/api-gateway/.env.example) | Port `3000`, the shared service key, and the three service URLs |
| [`backend/market-service/.env.example`](backend/market-service/.env.example) | Port `4001`, the shared service key, and optional Alpaca credentials. Leave both Alpaca credential fields blank for seeded stock prices. Binance.US uses a public stream. |
| [`backend/portfolio-service/.env.example`](backend/portfolio-service/.env.example) | Port `4002`, the shared service key, and the Market Service URL |
| [`backend/ai-agent-service/.env.example`](backend/ai-agent-service/.env.example) | Port `3003`, gateway URL, shared service key, Groq model, key, and AI mode. Set `AI_MODE=mock` and leave `GROQ_API_KEY` blank for a keyless run. Set `AI_MODE=live` and supply a Groq key here for live AI. |

When setting `SERVICE_API_KEY` explicitly, use the same value in the gateway and all three backend services. When leaving it unset, the local default is `local-development-key`. Keep local `.env` files out of Git and the submission ZIP.

```sh
npm run seed
npm start
```

Seeding creates local databases and resets the demo account, including its order history and watchlist. Run it before starting the app. Open the [React app](http://localhost:5173) and check [gateway health](http://localhost:3000/api/health) for three up services.

1. Open **Trade**, choose AAPL, and buy one share. Confirm that the order form shows a success message.
2. Open **Portfolio** to check cash and the new position. Open **History** to find the trade. Sell the share to see the holding removed and the sell recorded.
3. Open **Watchlist**. Add MSFT with a target price, edit the notes, and remove the item.
4. Open **AI Assistant**. Ask “What is the price of BTC?” or “Summarize my holdings.”

## Testing

The majority of results are from December 3, 2026 on commit `91f4b5f`. The three lines that failed previously have been retested on December 7, 2026 on commit `415bcfd` and they succeed. The following requests use the default gateway port and the direct service URL for the key check. Send the bodies of the requests in JSON format with `Content-Type: application/json`. Use the ID from the create test for the next four watchlist requests.

| Request | Expected | Actual | Result |
| --- | --- | --- | --- |
| `GET /api/health` with all services running | `200`, all three services up | `200`, Market, Portfolio, and AI all `up` | Pass |
| `POST /api/watchlist` with `{"assetId":4,"targetPrice":123,"notes":"audit create"}` | `201`, new MSFT watchlist item | `201`, item ID and specified notes returned | Pass |
| `GET /api/watchlist/:id` | `200`, matching item | `200`, returned the new item with `audit create` | Pass |
| `PATCH /api/watchlist/:id` with `{"notes":"audit update"}` | `200`, edited notes | `200`, notes changed to `audit update` | Pass |
| `DELETE /api/watchlist/:id` | `204`, empty body | `204`, empty body | Pass |
| Repeat `GET /api/watchlist/:id` after deletion | JSON `404` | `404`, `Watchlist item not found` | Pass |
| `POST /api/orders` with `{"assetId":4,"type":"BUY","quantity":1}` | `201`, cash decreases and trade appears in holdings and history | `201`, subsequent GETs showed lower cash, the MSFT position, and matching history ID | Pass |
| `POST /api/ai/chat` with `{"question":"x"}` | JSON `400` | `400`, `Enter a question (2-500 characters).` | Pass |
| `GET http://localhost:4002/api/account` without `x-api-key` | JSON `401` | `401`, `Invalid API key` | Pass |
| Stop AI Agent, then `POST /api/ai/chat` with a valid question | JSON `502`, gateway health `503`, unaffected features available | `502` for chat, health `503` with AI marked down, account and assets `200` | Pass |
| `POST /api/ai/chat` with `{"question":"What is the price of BTC?"}` in mock mode | `200`, mock answer and quote tool trace without Groq | `200`, `mode: "mock"`, trace included `get_quote` | Pass |
| `POST /api/ai/chat` with `{"question":"Use the quote tool to find the current price of AAPL."}` in configured live mode | `200`, live answer with a quote tool trace | `200`, `mode: "live"`, summary and `get_quote` present | Pass |
| `POST /api/watchlist` with an invalid asset | JSON `400` | `400`, `{"error":"Invalid asset"}` | Pass |
| `GET /api/unknown` | JSON `404` | `404`, `{"error":"Not found"}` | Pass |
| Stop Market, then `POST /api/orders` with a valid order | JSON `503` | `503`, `{"error":"Market service is temporarily unavailable"}` | Pass |

To reproduce the AI outage, start the gateway, Market, Portfolio, and React in separate terminals with `npm start --prefix backend/api-gateway`, `npm start --prefix backend/market-service`, `npm start --prefix backend/portfolio-service`, and `npm run dev --prefix frontend`. Start AI with `npm start --prefix backend/ai-agent-service` in another terminal, then stop only that terminal with Ctrl+C.

Chrome checks covered buying AAPL, seeing the new holding and history row, editing and deleting a watchlist item, rendering an AI answer, and continuing to Portfolio after an AI outage. With Market stopped, Trade showed an error and Portfolio showed saved holdings. With Portfolio stopped, History showed an error and Trade still loaded. “Try it out” returned `200` for the health route in each Swagger UI.

## Team

| Member | Contributions |
| --- | --- |
| Huy Le | Built the Groq agent, read-only tools, and mock mode, and wired the AI service and its routes into the gateway and root scripts. Integrated Binance.US crypto quotes. Wrote and updated the AI and gateway OpenAPI documentation. |
| Duy Ly | Created the API Gateway and the service API key between the gateway and services, and moved the backend into separate Portfolio and Market services. |
| Yusuf Shakhpaz | Simplified the local microservices architecture, added watchlist CRUD and the React trade and portfolio workflows, and hardened the services (error handling, validation, timeouts). |

### AI Assistance

OpenAI Codex audited the clean-checkout setup, updated the README and diagrams, and helped implement JSON error handling, serialized Portfolio writes, AI output validation and timeouts, and the visible tool trace. Codex checked the changes with isolated API and browser runs, including stopped services and live and mock AI. Earlier team-authored implementation and testing credits are listed above. Each member should confirm any additional AI tools used, significant suggestions accepted, how they reviewed them, and which implementation and tests they completed themselves.

Huy Le used Claude by Anthropic for debugging parts of the service code and gateway routes, identifying bugs in the OpenAPI files, and spotting errors in the README file and sprint status reports. He examined the recommendations and implemented those which he found helpful. He connected the service with the gateway and tested it in live and mock modes, checking scenarios such as 400, 401, 429, 502, and 503.

### Final Sprint Review

This is the Sprint 3 review, based on the repository and the December 7 verification, for the December 5–11 sprint.

| Report heading | Review |
| --- | --- |
| Team Status | **On track.** The trading, watchlist, and AI trace workflows pass, and the gateway specification now documents the AI routes. The demo video is assembled. Remaining work is the slides PDF, a fresh-clone check, and final packaging. |
| Check-in Requested? | No. |
| Sprint Goal | Fix the remaining rubric gaps, verify a clean setup, and record and assemble the final submission. |
| Service Status | Gateway (Duy) — working and documented, including the AI routes. Market (Yusuf, with Huy on Binance.US) — working and documented. Portfolio (Yusuf) — working with serialized writes and service outage handling. AI Agent (Huy) — working in live and mock mode, with tool traces visible in React. |
| Summary of Progress | Verified clean install and seed, real market and Groq calls, watchlist CRUD, simulated orders, and isolation of all three service outages. Fixed the three error-handling cases that failed in the first test round and reran them. Updated both OpenAPI specifications (Redocly: 0 errors) and the README. Recorded and assembled the demo video. |
| Backlog Status | Verified core trading, watchlist, portfolio, and assistant workflows. API documentation is complete. Final packaging remains. Deferred portfolio snapshots and individual logins. |
| Who Did What | Huy: Binance WebSocket integration ([83d27a2](https://github.com/Shakhpazy/paper-trade/commit/83d27a2)); AI agent service, tools, and gateway wiring ([dc36a25](https://github.com/Shakhpazy/paper-trade/commit/dc36a25)); README update ([f68a0b5](https://github.com/Shakhpazy/paper-trade/commit/f68a0b5)); Sprint 3 OpenAPI and README updates (this documentation PR). Duy and Yusuf: see the Team table. |
| Risks and Challenges | External feeds and Groq availability can affect the live demo. The demo was recorded with live AI, and mock mode remains the fallback. |
| Next Steps | Merge the documentation PR, run a fresh-clone setup from the README, confirm instructor access to the repository, and submit the ZIP by December 11. |
| Retrospective | Separate services made it possible to verify one outage at a time. The route list drifted from the gateway spec after the AI service was added, and the Sprint 3 documentation update fixed it. Keep the gateway spec and a request check in the same change as new routes. |

Sprint 1 and Sprint 2 status reports are separate Canvas submissions.

### Challenges and future work

The external feeds and local demo account made it possible to exercise the real trading flow from a fresh setup. Future releases can add user isolation, historical portfolio snapshots, and database transactions across multiple Portfolio Service instances.
