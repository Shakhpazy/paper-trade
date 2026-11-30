import { getSessionToken } from "@/lib/utils";

// Every request to the backend goes through the API Gateway at VITE_API_URL
const apiUrl = import.meta.env.VITE_API_URL;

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

type OrderInput = {
  assetId: number;
  type: "BUY" | "SELL";
  quantity: number;
};

type OrderError = {
  error?: string;
};

// Market data (public)

export async function fetchAssets(): Promise<Asset[]> {
  const response = await fetch(`${apiUrl}/api/assets`);

  if (!response.ok) {
    throw new Error("Failed to fetch assets");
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
  const response = await fetch(`${apiUrl}/api/assets/live/${symbol}`);

  if (!response.ok) {
    throw new Error("Live price is not available");
  }

  return response.json();
}

// User data (requires a signed-in user)

export async function fetchAccountCash(): Promise<CashBalance> {
  const token = await getSessionToken();

  if (!token) {
    throw new Error("User not authenticated");
  }

  const response = await fetch(
    `${apiUrl}/api/account`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch account cash");
  }

  return response.json();
}

export async function fetchHoldings(): Promise<Holding[]> {
  const token = await getSessionToken();

  if (!token) {
    throw new Error("User not authenticated");
  }

  const response = await fetch(
    `${apiUrl}/api/holdings`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch holdings");
  }

  return response.json();
}

export async function fetchTransactions(): Promise<Transaction[]> {
  const token = await getSessionToken();

  if (!token) {
    throw new Error("User not authenticated");
  }

  const response = await fetch(
    `${apiUrl}/api/transactions`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch transactions");
  }

  return response.json();
}

export async function placeOrder(order: OrderInput) {
  const token = await getSessionToken();

  if (!token) {
    throw new Error("User not authenticated");
  }

  const response = await fetch(
    `${apiUrl}/api/orders`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(order),
    }
  );

  if (!response.ok) {
    const data: OrderError = await response.json();
    throw new Error(data.error || "Failed to place order");
  }

  return response.json();
}
