import { useQuery } from "@tanstack/react-query";
import { fetchWatchlist } from "@/services/api";

export function useWatchlist() {
  return useQuery({
    queryKey: ["watchlist"],
    queryFn: fetchWatchlist,
  });
}
