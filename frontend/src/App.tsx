import { Routes, Route, Navigate } from "react-router";
import DashboardLayout from "./layouts/DashboardLayout";
import Portfolio from "./pages/Portfolio";
import Trade from "./pages/Trade";
import History from "./pages/History";
import TradeTicker from "./pages/TradeTicker"
import Watchlist from "./pages/Watchlist";
import AiAssistant from "./pages/AiAssistant";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/portfolio" replace />} />
      <Route element={<DashboardLayout />}>
        <Route path="/dashboard" element={<Navigate to="/portfolio" replace />} />
        <Route path="/portfolio" element={<Portfolio />} />
        <Route path="/trade" element={<Trade />} />
        <Route path="/watchlist" element={<Watchlist />} />
        <Route path="/history" element={<History />} />
        <Route path="/assistant" element={<AiAssistant />} />
        <Route path="/trade/:ticker" element={<TradeTicker />} />
      </Route>

      <Route path="*" element={<Navigate to="/portfolio" replace />} />
    </Routes>
  );
}
