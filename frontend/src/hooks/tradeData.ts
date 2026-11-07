import { getSessionToken } from "@/lib/utils";

type OrderInput = {
  assetId: number;
  type: "BUY" | "SELL";
  quantity: number;
};

type OrderError = {
  error?: string;
};

export async function placeOrder(order: OrderInput) {
  const token = await getSessionToken();

  if (!token) {
    throw new Error("User not authenticated");
  }

  const response = await fetch(
    `${import.meta.env.VITE_BACKEND_API}/api/orders`,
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
