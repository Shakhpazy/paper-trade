import { useQuery } from "@tanstack/react-query";
import { fetchHoldings } from "@/services/api";

export function useHoldings() {
  return useQuery({
    queryKey: ["holdings"],
    queryFn: fetchHoldings,
    refetchInterval: 3000,
  });
}
