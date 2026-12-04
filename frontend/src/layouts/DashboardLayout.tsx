import {
  ArrowLeftRight,
  Bot,
  ChartNoAxesCombined,
  Clock3,
  Star,
  WalletCards,
} from "lucide-react";
import { NavLink, Outlet } from "react-router";

const navigation = [
  { label: "Portfolio", to: "/portfolio", icon: WalletCards },
  { label: "Trade", to: "/trade", icon: ArrowLeftRight },
  { label: "Watchlist", to: "/watchlist", icon: Star },
  { label: "History", to: "/history", icon: Clock3 },
  { label: "AI Assistant", to: "/assistant", icon: Bot },
];

export default function DashboardLayout() {
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="sticky top-0 flex h-screen w-[76px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-3 py-5 md:w-64 md:px-4">
        <div className="flex h-10 items-center gap-3 px-2">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <ChartNoAxesCombined className="size-5" />
          </div>
          <div className="hidden leading-tight md:block">
            <p className="font-semibold tracking-tight">PaperTrade</p>
            <p className="text-xs text-muted-foreground">Practice account</p>
          </div>
        </div>

        <nav className="mt-8 flex flex-1 flex-col gap-1" aria-label="Dashboard navigation">
          {navigation.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={label}
              aria-label={label}
              className={({ isActive }) =>
                `flex min-h-11 items-center justify-center gap-3 rounded-xl px-3 text-sm font-medium md:justify-start ${
                  isActive ? "bg-sidebar-accent" : "text-muted-foreground hover:bg-sidebar-accent"
                }`
              }
            >
              <Icon className="size-[18px] shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="min-w-0 flex-1 overflow-x-hidden">
          <Outlet />
        </main>
        <footer className="border-t px-5 py-3 text-xs text-muted-foreground sm:px-8">
          Paper Trade · Simulated trades only
        </footer>
      </div>
    </div>
  );
}
