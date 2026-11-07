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
|-- frontend/   React client
|-- backend/    Express API and database queries
|-- database/   Supabase PostgreSQL schema reference
|-- README.md
```

## Setup

Install dependencies in both directories:

```bash
cd frontend
npm ci

cd ../backend
npm ci
```

Create `frontend/.env.local`:

```env
VITE_BACKEND_API=http://localhost:3000
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Create `backend/.env.local`:

```env
DATABASE_URL=your_postgres_connection_string
SUPABASE_URL=your_supabase_url
SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
ALPACA_API_KEY=your_alpaca_key
ALPACA_SECRET_KEY=your_alpaca_secret
```

Never commit real environment files or service-role keys.

The database structure is documented in `database/schema.sql`. The application does not execute this file automatically.

## Run the application

Start the backend:

```bash
cd backend
npm start
```

Start the frontend in a second terminal:

```bash
cd frontend
npm run dev
```

Open the Vite URL, usually `http://localhost:5173`.

## Test the prototype

1. Sign in with a Supabase user that has a paper account.
2. Open Trade and select an asset.
3. Submit a buy or sell order.
4. Confirm the updated cash and holdings on Portfolio.
5. Confirm the order appears in History.

The optional AI portfolio summary, watchlist workflows, and portfolio snapshots are planned for Phase III.
