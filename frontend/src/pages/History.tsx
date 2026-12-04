import { useTransactions } from "@/hooks/transactionData";

export default function History() {
  const { data: transactions = [], isPending, isError } = useTransactions();

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Paper account</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">History</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
          Review your completed orders and account activity.
        </p>
      </header>

      {isPending && <p className="text-sm text-muted-foreground" role="status">Loading transactions...</p>}
      {isError && <p className="text-sm text-destructive" role="alert">Transaction history is temporarily unavailable.</p>}

      {!isPending && !isError && transactions.length === 0 && (
        <section className="flex min-h-72 items-center justify-center rounded-2xl border border-dashed bg-card/60 p-8 text-center">
          <div className="max-w-sm">
            <h2 className="font-semibold">No trade history yet</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Completed simulated orders will appear here.
            </p>
          </div>
        </section>
      )}

      {transactions.length > 0 && (
        <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
          <h2 className="font-semibold">Transactions</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead className="border-b text-sm text-muted-foreground">
                <tr>
                  <th className="py-3">Asset</th>
                  <th className="py-3">Type</th>
                  <th className="py-3 text-right">Quantity</th>
                  <th className="py-3 text-right">Price</th>
                  <th className="py-3 text-right">Total</th>
                  <th className="py-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <img src={transaction.logo_url} alt="" className="size-8 object-contain" />
                        <div>
                          <p className="font-medium">{transaction.symbol}</p>
                          <p className="text-sm text-muted-foreground">{transaction.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className={`py-4 font-medium ${transaction.type === "SELL" ? "text-destructive" : "text-primary"}`}>
                      {transaction.type}
                    </td>
                    <td className="py-4 text-right">{Number(transaction.quantity)}</td>
                    <td className="py-4 text-right">${Number(transaction.price_per_unit).toFixed(2)}</td>
                    <td className="py-4 text-right">${Number(transaction.total_amount).toFixed(2)}</td>
                    <td className="py-4 text-right text-sm text-muted-foreground">
                      {new Date(transaction.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
