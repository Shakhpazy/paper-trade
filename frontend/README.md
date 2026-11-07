# Paper Trade Frontend

The frontend is a React and TypeScript client built with Vite. It provides authentication screens, dashboard navigation, live asset prices, trading controls, portfolio holdings, and transaction history.

## Setup

```bash
npm ci
```

Create `.env.local`:

```env
VITE_BACKEND_API=http://localhost:3000
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Only use the Supabase publishable key in the frontend.

## Commands

```bash
npm run dev      # Start the development server
npm run lint     # Run ESLint
npm run build    # Type-check and build the app
npm run preview  # Preview the production build
```

## Main routes

- `/login` and `/signup` - Authentication
- `/dashboard` - Account overview
- `/trade` - Live assets
- `/trade/:ticker` - Chart and order form
- `/portfolio` - Cash, holdings, and profit or loss
- `/history` - Completed transactions

Private API requests send the current Supabase access token to the backend.
