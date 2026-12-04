import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAccountCash } from "@/hooks/accountData";
import type { Asset } from "@/services/api";
import { placeOrder } from "@/services/api";

type TradeOrderFormProps = {
  asset: Asset;
};

export function TradeOrderForm({ asset }: TradeOrderFormProps) {
  const queryClient = useQueryClient();
  const accountQuery = useAccountCash();
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [quantity, setQuantity] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const price = Number(asset.last_price);
  const total = Number(quantity) * price;
  const availableCash = Number(accountQuery.data?.cash_balance ?? 0);

  async function handleOrder() {
    const orderQuantity = Number(quantity);
    setMessage("");
    setError("");

    if (!Number.isFinite(orderQuantity) || orderQuantity <= 0) {
      setError("Enter a quantity greater than zero.");
      return;
    }

    setIsSubmitting(true);

    try {
      await placeOrder({
        assetId: asset.id,
        type: side,
        quantity: orderQuantity,
      });

      setQuantity("");
      setMessage(`${side === "BUY" ? "Bought" : "Sold"} ${orderQuantity} ${asset.symbol}.`);
      await queryClient.invalidateQueries({ queryKey: ["account-cash"] });
      await queryClient.invalidateQueries({ queryKey: ["holdings"] });
      await queryClient.invalidateQueries({ queryKey: ["transactions"] });
    } catch (orderError) {
      setError(orderError instanceof Error ? orderError.message : "Failed to place order");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Market order</p>
          <h2 className="mt-1 text-xl font-semibold">Trade {asset.symbol}</h2>
        </div>
        <p className="font-medium">${price.toFixed(2)}</p>
      </div>

      <div className="mt-5 rounded-xl border bg-muted/30 px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">Cash available</p>
          <p className="font-semibold tabular-nums">
            {accountQuery.isPending
              ? "Loading..."
              : accountQuery.isError
                ? "Unavailable"
                : availableCash.toLocaleString(undefined, { style: "currency", currency: "USD" })}
          </p>
        </div>
        {side === "BUY" && total > availableCash && (
          <p className="mt-2 text-xs text-destructive">This order is above your available cash.</p>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant={side === "BUY" ? "default" : "outline"}
          onClick={() => setSide("BUY")}
          className="h-10"
        >
          Buy
        </Button>
        <Button
          type="button"
          variant={side === "SELL" ? "destructive" : "outline"}
          onClick={() => setSide("SELL")}
          className="h-10"
        >
          Sell
        </Button>
      </div>

      <div className="mt-6">
        <label htmlFor="quantity" className="text-sm font-medium">Quantity</label>
        <Input
          id="quantity"
          type="number"
          min="0"
          step="any"
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
          placeholder="0"
          className="mt-2 h-10"
        />
      </div>

      <div className="my-6 flex items-center justify-between border-y py-4">
        <p className="text-sm text-muted-foreground">Estimated total</p>
        <p className="font-semibold">${total.toFixed(2)}</p>
      </div>

      {message && <p className="mb-4 text-sm text-primary" role="status">{message}</p>}
      {error && <p className="mb-4 text-sm text-destructive" role="alert">{error}</p>}

      <Button
        type="button"
        variant={side === "SELL" ? "destructive" : "default"}
        className="h-10 w-full"
        onClick={handleOrder}
        disabled={isSubmitting}
      >
        {isSubmitting ? "Placing order..." : `${side === "BUY" ? "Buy" : "Sell"} ${asset.symbol}`}
      </Button>
    </section>
  );
}
