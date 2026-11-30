import { useQuery } from "@tanstack/react-query";
import { fetchAccountCash } from "@/services/api";

export function useAccountCash() {
  return useQuery({
    queryKey: ["account-cash"],
    queryFn: fetchAccountCash,
  });
}
