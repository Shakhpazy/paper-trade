# Market Service

The market service is a Node.js and Express API. It streams live stock prices from Alpaca and crypto prices from Binance.US, and saves the latest prices to the database every minute as a fallback.

## Setup

```bash
npm i
```

Create `.env`:

```env
SERVICE_API_KEY=your_shared_service_key
DATABASE_URL=your_postgres_connection_string
ALPACA_API_KEY=your_alpaca_key
ALPACA_SECRET_KEY=your_alpaca_secret
```

## Run the service

```bash
npm start
```

The service runs at `http://localhost:4001`. The frontend reaches it through the API Gateway at `http://localhost:3000`.

Swagger UI for this service is at `http://localhost:4001/docs`.

## Main endpoints

Public market data:

- `GET /api/assets`
- `GET /api/assets/live`
- `GET /api/assets/live/:symbol`

## Seed the database

Add the supported assets to a new database. Assets that already exist are skipped.

```bash
npm run seed
```
