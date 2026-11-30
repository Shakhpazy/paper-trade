import { useQuery } from "@tanstack/react-query";
import { useAssets } from "@/hooks/useLiveAssets";
import { fetchLivePrice } from "@/services/api";

export function useLiveAsset(symbol?: string) {
  const normalizedSymbol = symbol?.toUpperCase();
  const assetsQuery = useAssets();

  const priceQuery = useQuery({
    queryKey: ["live-price", normalizedSymbol],
    queryFn: () => fetchLivePrice(normalizedSymbol!),
    enabled: Boolean(normalizedSymbol),
    refetchInterval: 3000,
    retry: false,
  });

  const asset = assetsQuery.data?.find(
    (candidate) => candidate.symbol === normalizedSymbol
  );

  return {
    data: asset ? { ...asset, ...priceQuery.data } : undefined,
    isPending: assetsQuery.isPending,
    isError: assetsQuery.isError,
    error: assetsQuery.error,
    isLive: Boolean(priceQuery.data),
  };
}
