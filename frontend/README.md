# Paper Trade Frontend

The frontend is a React and TypeScript client built with Vite. It provides dashboard navigation, live asset prices, trading controls, portfolio holdings, and transaction history. Authentication is intentionally out of scope; all local users share the seeded demo paper account.

## Setup

```bash
npm i
```

Create `.env.local`:

```env
VITE_API_URL=http://localhost:3000
```

## Commands

```bash
npm run dev      # Start the development server
npm run lint     # Run ESLint
npm run build    # Type-check and build the app
npm run preview  # Preview the production build
```

## Main routes

- `/dashboard` - Account overview
- `/trade` - Live assets
- `/trade/:ticker` - Chart and order form
- `/portfolio` - Cash, holdings, and profit or loss
- `/history` - Completed transactions
