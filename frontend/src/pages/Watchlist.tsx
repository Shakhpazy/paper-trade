import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWatchlist } from "@/hooks/watchlistData";
import { useLiveAssets } from "@/hooks/useLiveAssets";
import {
  createWatchlistItem,
  deleteWatchlistItem,
  updateWatchlistItem,
  type WatchlistItem,
} from "@/services/api";

type EditValues = {
  targetPrice: string;
  notes: string;
};

function formatPrice(value: number) {
  if (!value) return "Unavailable";

  return value.toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: value < 1 ? 4 : 2,
    maximumFractionDigits: value < 1 ? 4 : 2,
  });
}

function AssetIcon({ src, name, symbol }: { src: string; name: string; symbol: string }) {
  const [failed, setFailed] = useState(false);
  const darkLogo = ["AAPL", "AMD", "XRP"].includes(symbol);

  return (
    <div className="flex size-11 shrink-0 items-center justify-center">
      {src && !failed ? (
        <img
          src={src}
          alt={`${name} logo`}
          className={`size-9 object-contain ${darkLogo ? "brightness-0 dark:invert" : ""}`}
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="text-xs font-bold text-slate-700">{symbol.slice(0, 3)}</span>
      )}
    </div>
  );
}

export default function Watchlist() {
  const queryClient = useQueryClient();
  const watchlistQuery = useWatchlist();
  const assetsQuery = useLiveAssets();
  const [assetId, setAssetId] = useState("");
  const [targetPrice, setTargetPrice] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<EditValues>({ targetPrice: "", notes: "" });
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const watchlist = watchlistQuery.data || [];
  const assets = assetsQuery.data || [];
  const watchedIds = watchlist.map((item) => item.asset_id);
  const availableAssets = assets.filter((asset) => !watchedIds.includes(asset.id));

  const createMutation = useMutation({
    mutationFn: createWatchlistItem,
    onSuccess: async (item) => {
      await queryClient.invalidateQueries({ queryKey: ["watchlist"] });
      setAssetId("");
      setTargetPrice("");
      setNotes("");
      setError("");
      setMessage(`${item.symbol} added to your watchlist.`);
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: EditValues }) =>
      updateWatchlistItem(id, {
        targetPrice: Number(values.targetPrice),
        notes: values.notes.trim(),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["watchlist"] });
      setEditingId(null);
      setError("");
      setMessage("Watchlist item updated.");
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteWatchlistItem,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["watchlist"] });
      setDeleteId(null);
      setError("");
      setMessage("Watchlist item removed.");
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!assetId) {
      setError("Choose an asset.");
      return;
    }
    if (!Number.isFinite(Number(targetPrice)) || Number(targetPrice) <= 0) {
      setError("Enter a valid target price.");
      return;
    }

    createMutation.mutate({
      assetId: Number(assetId),
      targetPrice: Number(targetPrice),
      notes: notes.trim(),
    });
  }

  function startEditing(item: WatchlistItem) {
    setEditingId(item.id);
    setDeleteId(null);
    setEditValues({ targetPrice: String(item.target_price), notes: item.notes });
  }

  function saveEdit(item: WatchlistItem) {
    setError("");
    setMessage("");
    if (!Number.isFinite(Number(editValues.targetPrice)) || Number(editValues.targetPrice) <= 0) {
      setError("Enter a valid target price.");
      return;
    }

    updateMutation.mutate({ id: item.id, values: editValues });
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
      <header className="mb-7">
        <h1 className="text-3xl font-semibold tracking-tight">Watchlist</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Track assets and save the prices you are waiting for.
        </p>
      </header>

      {assetsQuery.isPriceError && assets.length > 0 && (
        <p className="mb-5 text-sm text-muted-foreground" role="status">Price updates are unavailable. Showing the last available prices.</p>
      )}

      {(error || message) && (
        <div
          className={`mb-5 rounded-lg border px-4 py-3 text-sm ${
            error ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-primary/30 bg-primary/10"
          }`}
          role={error ? "alert" : "status"}
        >
          {error || message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Your assets</h2>
            <span className="text-sm text-muted-foreground">
              {watchlist.length} {watchlist.length === 1 ? "asset" : "assets"}
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border bg-card">
            {watchlistQuery.isPending && (
              <p className="p-6 text-sm text-muted-foreground" role="status">Loading watchlist...</p>
            )}

            {watchlistQuery.isError && (
              <p className="p-6 text-sm text-destructive" role="alert">{watchlistQuery.error.message}</p>
            )}

            {!watchlistQuery.isPending && !watchlistQuery.isError && watchlist.length === 0 && (
              <div className="p-10 text-center">
                <p className="font-medium">Your watchlist is empty</p>
                <p className="mt-1 text-sm text-muted-foreground">Add your first asset using the form.</p>
              </div>
            )}

            <div className="divide-y">
              {watchlist.map((item) => {
                const liveAsset = assets.find((asset) => asset.id === item.asset_id);
                const logoUrl = liveAsset?.logo_url || item.logo_url;
                const currentPrice = Number(liveAsset?.last_price || 0);
                const target = Number(item.target_price);
                const difference = currentPrice ? ((target - currentPrice) / currentPrice) * 100 : null;
                const isEditing = editingId === item.id;
                const isDeleting = deleteId === item.id;

                return (
                  <article key={item.id} className="p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <AssetIcon src={logoUrl} name={item.name} symbol={item.symbol} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold">{item.symbol}</h3>
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                              {item.asset_type === "STOCK" ? "Stock" : "Crypto"}
                            </span>
                          </div>
                          <p className="truncate text-sm text-muted-foreground">{item.name}</p>
                        </div>
                      </div>

                      {!isEditing && !isDeleting && (
                        <>
                          <div className="grid grid-cols-2 gap-6 sm:w-64">
                            <div>
                              <p className="text-xs text-muted-foreground">Current</p>
                              <p className="mt-1 font-semibold tabular-nums">{formatPrice(currentPrice)}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Target</p>
                              <p className="mt-1 font-semibold tabular-nums">{formatPrice(target)}</p>
                              {difference !== null && (
                                <p className="text-xs text-muted-foreground">{difference <= 0 ? "Target reached" : `${difference.toFixed(1)}% away`}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex justify-end gap-1">
                            <Link to={`/trade/${item.symbol}`} className="inline-flex h-9 items-center gap-1 rounded-md px-3 text-sm font-medium hover:bg-muted">
                              Trade <ArrowRight className="size-4" />
                            </Link>
                            <Button type="button" variant="ghost" size="icon" className="size-9" onClick={() => startEditing(item)} aria-label={`Edit ${item.symbol}`}>
                              <Pencil className="size-4" />
                            </Button>
                            <Button type="button" variant="ghost" size="icon" className="size-9" onClick={() => { setDeleteId(item.id); setEditingId(null); }} aria-label={`Delete ${item.symbol}`}>
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="mt-4 grid gap-3 border-t pt-4">
                        <Input
                          type="number"
                          min="0.0001"
                          step="any"
                          value={editValues.targetPrice}
                          onChange={(event) => setEditValues({ ...editValues, targetPrice: event.target.value })}
                          aria-label={`Target price for ${item.symbol}`}
                        />
                        <textarea
                          rows={2}
                          maxLength={240}
                          value={editValues.notes}
                          onChange={(event) => setEditValues({ ...editValues, notes: event.target.value })}
                          className="w-full resize-none rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          aria-label={`Notes for ${item.symbol}`}
                        />
                        <div className="flex justify-end gap-2">
                          <Button type="button" variant="ghost" onClick={() => setEditingId(null)}><X />Cancel</Button>
                          <Button type="button" onClick={() => saveEdit(item)} disabled={updateMutation.isPending}><Check />{updateMutation.isPending ? "Saving..." : "Save"}</Button>
                        </div>
                      </div>
                    ) : isDeleting ? (
                      <div className="mt-4 flex flex-col gap-3 rounded-lg bg-destructive/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm">Remove {item.symbol} from your watchlist?</p>
                        <div className="flex justify-end gap-2">
                          <Button type="button" variant="ghost" onClick={() => setDeleteId(null)}>Cancel</Button>
                          <Button type="button" variant="destructive" onClick={() => { setError(""); setMessage(""); deleteMutation.mutate(item.id); }} disabled={deleteMutation.isPending}>{deleteMutation.isPending ? "Removing..." : "Remove"}</Button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-4 border-t pt-4 text-sm text-muted-foreground">
                        {item.notes || "No notes added."}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <form onSubmit={handleCreate} className="h-fit rounded-xl border bg-card p-5 lg:sticky lg:top-6 lg:mt-8">
          <div className="flex items-center gap-2">
            <Plus className="size-4 text-primary" />
            <h2 className="font-semibold">Add asset</h2>
          </div>

          {assetsQuery.isPending && <p className="mt-3 text-sm text-muted-foreground" role="status">Loading assets...</p>}
          {assetsQuery.isError && (
            <p className="mt-3 text-sm text-destructive" role="alert">Assets are unavailable right now. You can still edit or remove saved items.</p>
          )}
          {!assetsQuery.isPending && !assetsQuery.isError && availableAssets.length === 0 && (
            <p className="mt-3 text-sm text-muted-foreground">No more assets to add.</p>
          )}

          <label htmlFor="watchlist-asset" className="mt-5 block text-sm font-medium">Asset</label>
          <select
            id="watchlist-asset"
            value={assetId}
            onChange={(event) => setAssetId(event.target.value)}
            className="mt-2 h-10 w-full rounded-md border bg-background px-3 text-sm"
            disabled={assetsQuery.isPending || assetsQuery.isError || createMutation.isPending}
          >
            <option value="">Select an asset</option>
            {availableAssets.map((asset) => (
              <option key={asset.id} value={asset.id}>{asset.symbol} · {asset.name}</option>
            ))}
          </select>

          <label htmlFor="watchlist-target" className="mt-4 block text-sm font-medium">Target price</label>
          <Input
            id="watchlist-target"
            type="number"
            min="0.0001"
            step="any"
            value={targetPrice}
            onChange={(event) => setTargetPrice(event.target.value)}
            placeholder="0.00"
            className="mt-2"
          />

          <label htmlFor="watchlist-notes" className="mt-4 block text-sm font-medium">Notes <span className="font-normal text-muted-foreground">(optional)</span></label>
          <textarea
            id="watchlist-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={240}
            rows={3}
            placeholder="Why are you watching it?"
            className="mt-2 w-full resize-none rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />

          <Button type="submit" className="mt-4 w-full" disabled={assetsQuery.isError || createMutation.isPending || availableAssets.length === 0}>
            {createMutation.isPending ? "Adding..." : "Add to watchlist"}
          </Button>
        </form>
      </div>
    </div>
  );
}
