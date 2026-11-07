import { PortfolioHoldings } from "@/components/portfolio-holdings";

export default function Portfolio() {
  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Paper account</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Portfolio</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
          Review your positions and account allocation.
        </p>
      </header>

      <PortfolioHoldings />
    </div>
  );
}
