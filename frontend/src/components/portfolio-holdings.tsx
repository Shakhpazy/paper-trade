import { useAccountCash } from "@/hooks/accountData";
import { useHoldings } from "@/hooks/portfolioData";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "react-router";

export function PortfolioHoldings() {
  const accountQuery = useAccountCash();
  const holdingsQuery = useHoldings();
  const holdings = holdingsQuery.data ?? [];
  const cash = Number(accountQuery.data?.cash_balance ?? 0);
  const invested = holdings.reduce(
    (total, holding) => total + Number(holding.quantity) * Number(holding.last_price),
    0
  );
  const accountValue = cash + invested;
  const isLoading = accountQuery.isPending || holdingsQuery.isPending;
  const isError = accountQuery.isError || holdingsQuery.isError;

  if (isLoading) {
    return <p className="text-sm text-muted-foreground" role="status">Loading portfolio...</p>;
  }

  if (isError) {
    return <p className="text-sm text-destructive" role="alert">Portfolio is temporarily unavailable.</p>;
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <section className="rounded-2xl border bg-card p-5 shadow-sm">
          <p className="text-sm text-muted-foreground">Total account value</p>
          <p className="mt-3 text-2xl font-semibold">${accountValue.toFixed(2)}</p>
        </section>
        <section className="rounded-2xl border bg-card p-5 shadow-sm">
          <p className="text-sm text-muted-foreground">Cash available</p>
          <p className="mt-3 text-2xl font-semibold">${cash.toFixed(2)}</p>
        </section>
        <section className="rounded-2xl border bg-card p-5 shadow-sm">
          <p className="text-sm text-muted-foreground">Holdings value</p>
          <p className="mt-3 text-2xl font-semibold">${invested.toFixed(2)}</p>
        </section>
      </div>

      {holdings.length === 0 ? (
        <section className="mt-4 flex min-h-72 items-center justify-center rounded-2xl border border-dashed bg-card/60 p-8 text-center">
          <div className="max-w-sm">
            <h2 className="font-semibold">No positions yet</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Your simulated holdings will appear here after you place a trade.
            </p>
          </div>
        </section>
      ) : (
        <section className="mt-4 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
          <h2 className="font-semibold">Current holdings</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead className="border-b text-sm text-muted-foreground">
                <tr>
                  <th className="py-3">Asset</th>
                  <th className="py-3 text-right">Quantity</th>
                  <th className="py-3 text-right">Average cost</th>
                  <th className="py-3 text-right">Current price</th>
                  <th className="py-3 text-right">Market value</th>
                  <th className="py-3 text-right">P&amp;L</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {holdings.map((holding) => {
                  const quantity = Number(holding.quantity);
                  const averageCost = Number(holding.average_cost);
                  const currentPrice = Number(holding.last_price);
                  const marketValue = quantity * currentPrice;
                  const profitLoss = (currentPrice - averageCost) * quantity;

                  return (
                    <tr key={holding.id}>
                      <td className="py-4">
                        <div className="flex items-center gap-3">
                          <img src={holding.logo_url} alt="" className="size-8 object-contain" />
                          <div>
                            <p className="font-medium">{holding.symbol}</p>
                            <p className="text-sm text-muted-foreground">{holding.name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 text-right">{quantity}</td>
                      <td className="py-4 text-right">${averageCost.toFixed(2)}</td>
                      <td className="py-4 text-right">${currentPrice.toFixed(2)}</td>
                      <td className="py-4 text-right">${marketValue.toFixed(2)}</td>
                      <td className={`py-4 text-right ${profitLoss < 0 ? "text-destructive" : "text-primary"}`}>
                        {profitLoss < 0 ? "-" : "+"}${Math.abs(profitLoss).toFixed(2)}
                      </td>
                      <td className="py-4 text-right">
                        <Link
                          to={`/trade/${holding.symbol}`}
                          className={buttonVariants()}
                        >
                          Trade
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
