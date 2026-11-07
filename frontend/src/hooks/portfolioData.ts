import { useQuery } from "@tanstack/react-query";
import { getSessionToken } from "@/lib/utils";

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

async function fetchHoldings(): Promise<Holding[]> {
  const token = await getSessionToken();

  if (!token) {
    throw new Error("User not authenticated");
  }

  const response = await fetch(
    `${import.meta.env.VITE_BACKEND_API}/api/holdings`,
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

export function useHoldings() {
  return useQuery({
    queryKey: ["holdings"],
    queryFn: fetchHoldings,
    refetchInterval: 3000,
  });
}
