// Every request to the backend goes through the API Gateway at VITE_API_URL
const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3000";

export type Asset = {
  id: number;
  symbol: string;
  name: string;
  asset_type: "STOCK" | "CRYPTO";
  logo_url: string;
  last_price: string | number;
  last_price_at: string;
  created_at: string;
};

export type LivePrice = {
  symbol: string;
  last_price: string | number;
  last_price_at: string;
};

type CashBalance = {
  cash_balance: number | string;
};

export type Holding = {
  id: string;
  asset_id: number;
  quantity: number | string;
  average_cost: number | string;
  updated_at: string;
  symbol: string;
  name: string;
  asset_type: "STOCK" | "CRYPTO";
  logo_url: string;
  last_price: number | string;
  last_price_at: string;
};

export type Transaction = {
  id: string;
  asset_id: number;
  type: "BUY" | "SELL";
  quantity: number | string;
  price_per_unit: number | string;
  total_amount: number | string;
  realized_pnl: number | string | null;
  created_at: string;
  symbol: string;
  name: string;
  logo_url: string;
};

export type WatchlistItem = {
  id: string;
  user_id: string;
  asset_id: number;
  symbol: string;
  name: string;
  asset_type: "STOCK" | "CRYPTO";
  logo_url: string;
  target_price: number | string;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type CreateWatchlistInput = {
  assetId: number;
  targetPrice: number;
  notes: string;
};

export type UpdateWatchlistInput = {
  targetPrice?: number;
  notes?: string;
};

export type AiAnswer = {
  mode: "live" | "mock";
  summary: string;
  key_points: string[];
  tools_used: string[];
  toolsUsed?: { tool: string; args: { symbol?: string } }[];
  symbols?: string[];
  aiGenerated?: boolean;
  disclaimer: string;
};

type OrderInput = {
  assetId: number;
  type: "BUY" | "SELL";
  quantity: number;
};

type OrderError = {
  error?: string;
};

async function getErrorMessage(response: Response, fallback: string) {
  if (response.status === 502 || response.status === 504) return fallback;

  const data = (await response.json().catch(() => ({}))) as OrderError;
  return data?.error || fallback;
}

// Market data (public)

export async function fetchAssets(): Promise<Asset[]> {
  const response = await fetch(`${apiUrl}/api/assets`);

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Market data is temporarily unavailable."));
  }

  return response.json();
}

export async function fetchLivePrices(): Promise<LivePrice[]> {
  const response = await fetch(
    `${apiUrl}/api/assets/live`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch live prices");
  }

  return response.json();
}

export async function fetchLivePrice(symbol: string): Promise<LivePrice> {
  const response = await fetch(`${apiUrl}/api/assets/live/${encodeURIComponent(symbol)}`);

  if (!response.ok) {
    throw new Error("Live price is not available");
  }

  return response.json();
}

// The project uses one local demo account, so these requests need no login token.

export async function fetchAccountCash(): Promise<CashBalance> {
  const response = await fetch(`${apiUrl}/api/account`);

  if (!response.ok) {
    throw new Error("Failed to fetch account cash");
  }

  return response.json();
}

export async function fetchHoldings(): Promise<Holding[]> {
  const response = await fetch(`${apiUrl}/api/holdings`);

  if (!response.ok) {
    throw new Error("Failed to fetch holdings");
  }

  return response.json();
}

export async function fetchTransactions(): Promise<Transaction[]> {
  const response = await fetch(`${apiUrl}/api/transactions`);

  if (!response.ok) {
    throw new Error("Failed to fetch transactions");
  }

  return response.json();
}

export async function placeOrder(order: OrderInput) {
  const response = await fetch(
    `${apiUrl}/api/orders`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(order),
    }
  );

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Paper trading is temporarily unavailable. Try again shortly."));
  }

  return response.json();
}

export async function fetchWatchlist(): Promise<WatchlistItem[]> {
  const response = await fetch(`${apiUrl}/api/watchlist`);

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Your watchlist is temporarily unavailable."));
  }

  return response.json();
}

export async function createWatchlistItem(
  input: CreateWatchlistInput
): Promise<WatchlistItem> {
  const response = await fetch(`${apiUrl}/api/watchlist`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Could not add this asset. Try again shortly."));
  }

  return response.json();
}

export async function updateWatchlistItem(
  id: string,
  input: UpdateWatchlistInput
): Promise<WatchlistItem> {
  const response = await fetch(`${apiUrl}/api/watchlist/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Could not update this asset. Try again shortly."));
  }

  return response.json();
}

export async function deleteWatchlistItem(id: string): Promise<void> {
  const response = await fetch(`${apiUrl}/api/watchlist/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Could not remove this asset. Try again shortly."));
  }
}

export async function askAiAgent(question: string): Promise<AiAnswer> {
  const response = await fetch(`${apiUrl}/api/ai/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  }).catch(() => {
    throw new Error("Could not connect to the assistant. Try again shortly.");
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "The assistant is temporarily unavailable. Try again shortly."));
  }

  return response.json();
}
