import { useQuery } from "@tanstack/react-query";
import { getSessionToken } from "@/lib/utils";

type CashBalance = {
  cash_balance: number | string;
};

async function fetchAccountCash(): Promise<CashBalance> {
  const token = await getSessionToken();

  if (!token) {
    throw new Error("User not authenticated");
  }

  const response = await fetch(
    `${import.meta.env.VITE_BACKEND_API}/api/account`,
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

export function useAccountCash() {
  return useQuery({
    queryKey: ["account-cash"],
    queryFn: fetchAccountCash,
  });
}
