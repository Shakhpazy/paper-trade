# Paper Trade

Paper Trade is a full-stack paper-trading application built by Huy Le, Duy Ly, and Yusuf Shakhpaz. Users can view market prices, place simulated buy and sell orders, review current holdings, and inspect transaction history without using real money.

## Technology

- React, TypeScript, and Vite
- Node.js and Express
- lowdb JSON document databases
- Alpaca and Binance.US market data

## Project structure

```text
paper-trade/
|-- frontend/                      React client
|-- backend/
|   |-- api-gateway/               Port 3000, forwards /api requests to the services
|   |-- market-service/            Port 4001, live Alpaca and Binance prices, assets
|   |-- portfolio-service/         Port 4002, demo account, orders, holdings, transactions
|-- package.json                   Root scripts
|-- README.md
```

## Setup

Install dependencies in every directory from the project root:

```bash
npm run install-all
```

Create and seed both local databases:

```bash
npm run seed
```

No database server, account, login, or environment file is required for local use. The local development defaults connect the frontend, gateway, and services automatically.

For live Alpaca stock prices, optionally copy each `.env.example` to `.env` and set the same `SERVICE_API_KEY` in the gateway and services. Add the Alpaca credentials only to Market Service. Without Alpaca credentials, seeded stock prices remain available.

Never commit real environment files or API keys.

Market Service owns `backend/market-service/data/db.json`. Portfolio Service separately owns `backend/portfolio-service/data/db.json`. Authentication is intentionally out of scope; the seeded demo account starts with $10,000.

## Run the application

Start the API Gateway, the backend service, and the frontend together from the project root:

```bash
npm start
```

Open the Vite URL, usually `http://localhost:5173`.

## Test the prototype

1. Open Trade and select an asset.
2. Submit a buy or sell order.
3. Confirm the updated cash and holdings on Portfolio.
4. Confirm the order appears in History.

The optional AI portfolio summary, watchlist workflows, and portfolio snapshots are planned for Phase III.
