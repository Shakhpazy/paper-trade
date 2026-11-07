import { useQuery } from "@tanstack/react-query";
import { getSessionToken } from "@/lib/utils";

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

async function fetchTransactions(): Promise<Transaction[]> {
  const token = await getSessionToken();

  if (!token) {
    throw new Error("User not authenticated");
  }

  const response = await fetch(
    `${import.meta.env.VITE_BACKEND_API}/api/transactions`,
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

export function useTransactions() {
  return useQuery({
    queryKey: ["transactions"],
    queryFn: fetchTransactions,
  });
}
