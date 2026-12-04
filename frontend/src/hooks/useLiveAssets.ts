import { useQuery } from "@tanstack/react-query";
import { fetchAssets, fetchLivePrices } from "@/services/api";

export function useAssets() {
  return useQuery({
    queryKey: ["assets"],
    queryFn: fetchAssets,
    staleTime: 10 * 60 * 1000,
  });
}

export function useLivePrices() {
  return useQuery({
    queryKey: ["live-prices"],
    queryFn: fetchLivePrices,
    refetchInterval: 3000,
  });
}

export function useLiveAssets() {
  const assetsQuery = useAssets();
  const pricesQuery = useLivePrices();

  const data = assetsQuery.data?.map((asset) => {
    const livePrice = pricesQuery.data?.find(
      (price) => price.symbol === asset.symbol
    );

    return { ...asset, ...livePrice };
  });

  return {
    ...assetsQuery,
    data,
    isPriceError: pricesQuery.isError,
  };
}
