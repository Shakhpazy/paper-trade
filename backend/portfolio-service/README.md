# Portfolio Service

The backend is a Node.js and Express API. It validates Supabase users, retrieves market data, and processes paper trades using PostgreSQL transactions.

## Setup

```bash
npm i
```

Create `.env.local`:

```env
DATABASE_URL=your_postgres_connection_string
SUPABASE_URL=your_supabase_url
SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
ALPACA_API_KEY=your_alpaca_key
ALPACA_SECRET_KEY=your_alpaca_secret
```

Keep database credentials and API secrets in the backend only.

## Run the API

```bash
npm start
```

The service runs at `http://localhost:4002`. The frontend reaches it through the API Gateway at `http://localhost:3000`.

## Main endpoints

Public market data:

- `GET /api/assets`
- `GET /api/assets/live`
- `GET /api/assets/live/:symbol`

Authenticated user data:

- `GET /api/account`
- `POST /api/account`
- `GET /api/holdings`
- `GET /api/transactions`
- `POST /api/orders`
- `GET /api/users`

Protected requests require this header:

```http
Authorization: Bearer <supabase_access_token>
```

When an order is placed, the backend validates the user, quantity, asset price, cash, and holdings. Cash, holdings, and transaction history are then updated in one database transaction.
