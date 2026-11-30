# Paper Trade

Paper Trade is a full-stack paper-trading application built by Huy Le, Duy Ly, and Yusuf Shakhpaz. Users can view market prices, place simulated buy and sell orders, review current holdings, and inspect transaction history without using real money.

## Technology

- React, TypeScript, and Vite
- Node.js and Express
- Supabase Auth and PostgreSQL
- Alpaca and Binance.US market data

## Project structure

```text
paper-trade/
|-- frontend/                      React client
|-- backend/
|   |-- api-gateway/               Port 3000, forwards /api requests to the services
|   |-- market-service/            Port 4001, live Alpaca and Binance prices, assets
|   |-- portfolio-service/         Port 4002, users, accounts, orders, holdings, transactions
|-- package.json                   Root scripts
|-- README.md
```

## Setup

Install dependencies in every directory from the project root:

```bash
npm run install-all
```

Create `frontend/.env.local`:

```env
VITE_API_URL=http://localhost:3000
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Create `backend/api-gateway/.env` by copying `backend/api-gateway/.env.example`.

`SERVICE_API_KEY` can be any secret string, but it must be the same in the API Gateway and every service. The services reject `/api` requests that do not include it, so they can only be reached through the gateway.

Create `backend/market-service/.env`:

```env
SERVICE_API_KEY=your_shared_service_key
DATABASE_URL=your_postgres_connection_string
ALPACA_API_KEY=your_alpaca_key
ALPACA_SECRET_KEY=your_alpaca_secret
```

Create `backend/portfolio-service/.env.local`:

```env
DATABASE_URL=your_postgres_connection_string
SUPABASE_URL=your_supabase_url
SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
SERVICE_API_KEY=your_shared_service_key
```

Never commit real environment files or service-role keys.

The database structure is documented in `backend/market-service/db/schema.sql` (assets) and `backend/portfolio-service/db/schema.sql` (accounts, holdings, transactions, watchlist, snapshots). The application does not execute these files automatically.

To add the supported assets (AAPL, TSLA, NVDA, BTC, ETH, XRP) to a new database, run from the project root:

```bash
npm run seed
```

Assets that already exist are skipped, so it is safe to run more than once.

## Run the application

Start the API Gateway, the backend services, and the frontend together from the project root:

```bash
npm start
```

Open the Vite URL, usually `http://localhost:5173`.

## Scripts

Run these from the project root:

| Script | What it does |
| --- | --- |
| `npm run install-all` | Installs dependencies in the root, every backend app, and the frontend |
| `npm start` | Starts the API Gateway, Market Service, Portfolio Service, and frontend together |
| `npm run seed` | Adds the supported assets to the database |
| `npm run lint:api` | Checks every `openapi.yaml` file with Redocly |

## API documentation

Each backend app serves Swagger UI at `/docs` while it is running:

- Public API (API Gateway): `http://localhost:3000/docs`
- Market service: `http://localhost:4001/docs`
- Portfolio service: `http://localhost:4002/docs`

The docs come from the `openapi.yaml` file in each app's folder. Check all of them with:

```bash
npm run lint:api
```

## Test the prototype

1. Sign in with a Supabase user that has a paper account.
2. Open Trade and select an asset.
3. Submit a buy or sell order.
4. Confirm the updated cash and holdings on Portfolio.
5. Confirm the order appears in History.

The optional AI portfolio summary, watchlist workflows, and portfolio snapshots are planned for Phase III.
