# Portfolio Service

The portfolio service is a Node.js and Express API with its own lowdb `data/db.json`. It processes paper trades for one demo account and gets asset information through the market service API. Authentication is intentionally out of scope for this class project.

## Setup

```bash
npm i
```

Optional `.env` overrides:

```env
SERVICE_API_KEY=your_shared_service_key
MARKET_SERVICE_URL=http://localhost:4001
```

Run `npm run seed` to create the demo account with $10,000.

## Run the API

```bash
npm start
```

The service runs at `http://localhost:4002`. The frontend reaches it through the API Gateway at `http://localhost:3000`.

## Main endpoints

Demo account data:

- `GET /api/account`
- `GET /api/holdings`
- `GET /api/transactions`
- `POST /api/orders`

When an order is placed, the backend validates the quantity, asset price, cash, and holdings. Cash, holdings, and transaction history are then updated in one database transaction.
