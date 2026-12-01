# Market Service

The market service is a Node.js and Express API. It owns a local lowdb `data/db.json`, streams live stock prices from Alpaca when keys are configured, and streams crypto prices from Binance.US.

## Setup

```bash
npm i
```

Create `.env`:

```env
SERVICE_API_KEY=your_shared_service_key
ALPACA_API_KEY=your_alpaca_key
ALPACA_SECRET_KEY=your_alpaca_secret
```

The environment file is optional for local development. Without Alpaca keys, the service uses seeded stock prices.

Seed its local database with `npm run seed`.

## Run the service

```bash
npm start
```

The service runs at `http://localhost:4001`. The frontend reaches it through the API Gateway at `http://localhost:3000`.

## Main endpoints

Public market data:

- `GET /api/assets`
- `GET /api/assets/live`
- `GET /api/assets/live/:symbol`
