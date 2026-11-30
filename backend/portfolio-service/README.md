# Portfolio Service

The portfolio service is a Node.js and Express API. It validates Supabase users and processes paper trades using PostgreSQL transactions. Live prices come from the market service.

## Setup

```bash
npm i
```

Create `.env.local`:

```env
DATABASE_URL=your_postgres_connection_string
SUPABASE_URL=your_supabase_url
SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
SERVICE_API_KEY=your_shared_service_key
MARKET_SERVICE_URL=http://localhost:4001
```

Keep database credentials and API secrets in the backend only.

## Run the API

```bash
npm start
```

The service runs at `http://localhost:4002`. The frontend reaches it through the API Gateway at `http://localhost:3000`.

Swagger UI for this service is at `http://localhost:4002/docs`.

## Main endpoints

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
