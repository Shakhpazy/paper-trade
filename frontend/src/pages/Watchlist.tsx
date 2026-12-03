import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, Pencil, Plus, Target, Trash2, X } from "lucide-react";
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

export default function Watchlist() {
  const queryClient = useQueryClient();
  const watchlistQuery = useWatchlist();
  const assetsQuery = useLiveAssets();
  const [assetId, setAssetId] = useState("");
  const [targetPrice, setTargetPrice] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<EditValues>({ targetPrice: "", notes: "" });
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const refreshWatchlist = () => queryClient.invalidateQueries({ queryKey: ["watchlist"] });

  const createMutation = useMutation({
    mutationFn: createWatchlistItem,
    onSuccess: async (item) => {
      await refreshWatchlist();
      setAssetId("");
      setTargetPrice("");
      setNotes("");
      setFormError("");
      setSuccessMessage(`${item.symbol} was added to your watchlist.`);
    },
    onError: (error) => setFormError(error.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: EditValues }) =>
      updateWatchlistItem(id, {
        targetPrice: Number(values.targetPrice),
        notes: values.notes,
      }),
    onSuccess: async (item) => {
      await refreshWatchlist();
      setEditingId(null);
      setFormError("");
      setSuccessMessage(`${item.symbol} was updated.`);
    },
    onError: (error) => setFormError(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteWatchlistItem,
    onSuccess: async () => {
      await refreshWatchlist();
      setDeleteId(null);
      setFormError("");
      setSuccessMessage("Watchlist item removed.");
    },
    onError: (error) => setFormError(error.message),
  });

  const watchlist = watchlistQuery.data ?? [];
  const watchedAssetIds = new Set(watchlist.map((item) => item.asset_id));
  const availableAssets = (assetsQuery.data ?? []).filter(
    (asset) => !watchedAssetIds.has(asset.id)
  );

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");

    const parsedAssetId = Number(assetId);
    const parsedTarget = Number(targetPrice);
    if (!Number.isInteger(parsedAssetId) || parsedAssetId <= 0) {
      setFormError("Choose an asset to watch.");
      return;
    }
    if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) {
      setFormError("Enter a target price greater than zero.");
      return;
    }
    if (notes.trim().length > 240) {
      setFormError("Notes must be 240 characters or fewer.");
      return;
    }

    createMutation.mutate({ assetId: parsedAssetId, targetPrice: parsedTarget, notes: notes.trim() });
  }

  function beginEdit(item: WatchlistItem) {
    setEditingId(item.id);
    setDeleteId(null);
    setFormError("");
    setSuccessMessage("");
    setEditValues({ targetPrice: String(item.target_price), notes: item.notes });
  }

  function saveEdit(item: WatchlistItem) {
    const parsedTarget = Number(editValues.targetPrice);
    if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) {
      setFormError("Enter a target price greater than zero.");
      return;
    }
    if (editValues.notes.trim().length > 240) {
      setFormError("Notes must be 240 characters or fewer.");
      return;
    }
    updateMutation.mutate({ id: item.id, values: { ...editValues, notes: editValues.notes.trim() } });
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Market focus</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Watchlist</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          Save assets, set a target, and keep your trade thesis close at hand.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <form onSubmit={handleCreate} className="h-fit rounded-2xl border bg-card p-5 shadow-sm sm:p-6 lg:sticky lg:top-6">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Plus className="size-5" aria-hidden="true" />
          </div>
          <h2 className="mt-5 text-lg font-semibold">Add an asset</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">Create a price target and a short note for your next move.</p>

          <label htmlFor="watchlist-asset" className="mt-6 block text-sm font-medium">Asset</label>
          <select
            id="watchlist-asset"
            value={assetId}
            onChange={(event) => setAssetId(event.target.value)}
            className="mt-2 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            disabled={assetsQuery.isPending || createMutation.isPending}
          >
            <option value="">Select an asset</option>
            {availableAssets.map((asset) => (
              <option key={asset.id} value={asset.id}>{asset.symbol} · {asset.name}</option>
            ))}
          </select>

          <label htmlFor="watchlist-target" className="mt-5 block text-sm font-medium">Target price</label>
          <Input
            id="watchlist-target"
            type="number"
            min="0.01"
            step="any"
            value={targetPrice}
            onChange={(event) => setTargetPrice(event.target.value)}
            placeholder="250.00"
            className="mt-2 h-10"
            disabled={createMutation.isPending}
          />

          <label htmlFor="watchlist-notes" className="mt-5 block text-sm font-medium">Notes <span className="text-muted-foreground">(optional)</span></label>
          <textarea
            id="watchlist-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={240}
            rows={4}
            placeholder="What would make this trade interesting?"
            className="mt-2 w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm leading-6 outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            disabled={createMutation.isPending}
          />
          <p className="mt-1 text-right text-xs text-muted-foreground">{notes.length}/240</p>

          <Button type="submit" className="mt-5 h-10 w-full" disabled={createMutation.isPending || availableAssets.length === 0}>
            {createMutation.isPending ? "Adding asset..." : "Add to watchlist"}
          </Button>
          {!assetsQuery.isPending && availableAssets.length === 0 && (
            <p className="mt-3 text-center text-xs text-muted-foreground">Every supported asset is already being watched.</p>
          )}
        </form>

        <section aria-labelledby="watchlist-heading">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="watchlist-heading" className="text-lg font-semibold">Your signals</h2>
              <p className="mt-1 text-sm text-muted-foreground">{watchlist.length} {watchlist.length === 1 ? "asset" : "assets"} under review</p>
            </div>
          </div>

          {(formError || successMessage) && (
            <div className={`mt-4 rounded-xl border px-4 py-3 text-sm ${formError ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-primary/30 bg-primary/10 text-primary"}`} role="status">
              {formError || successMessage}
            </div>
          )}

          {watchlistQuery.isPending && <p className="mt-6 text-sm text-muted-foreground">Loading watchlist...</p>}
          {watchlistQuery.isError && <p className="mt-6 text-sm text-destructive">{watchlistQuery.error.message}</p>}

          {!watchlistQuery.isPending && !watchlistQuery.isError && watchlist.length === 0 && (
            <div className="mt-6 flex min-h-72 items-center justify-center rounded-2xl border border-dashed bg-card/60 p-8 text-center">
              <div className="max-w-sm">
                <Target className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
                <h3 className="mt-4 font-semibold">No price targets yet</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">Choose an asset and record the price that would earn your attention.</p>
              </div>
            </div>
          )}

          <div className="mt-6 overflow-hidden rounded-2xl border bg-card shadow-sm">
            {watchlist.map((item) => {
              const isEditing = editingId === item.id;
              const isDeleting = deleteId === item.id;
              const liveAsset = (assetsQuery.data ?? []).find((asset) => asset.id === item.asset_id);
              const currentPrice = Number(liveAsset?.last_price ?? 0);
              const itemTargetPrice = Number(item.target_price);
              const targetDifference = currentPrice > 0
                ? ((itemTargetPrice - currentPrice) / currentPrice) * 100
                : null;
              return (
                <article key={item.id} className="border-b p-5 last:border-b-0 sm:p-6">
                  <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      {item.logo_url ? (
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-background p-2">
                          <img src={item.logo_url} alt="" className="size-full object-contain" />
                        </div>
                      ) : (
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted text-xs font-semibold">{item.symbol}</div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">{item.symbol}</h3>
                          <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">{item.asset_type}</span>
                        </div>
                        <p className="truncate text-sm text-muted-foreground">{item.name}</p>
                      </div>
                    </div>
                    {!isEditing && !isDeleting && (
                      <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 xl:max-w-2xl xl:grid-cols-[1fr_1fr_auto] xl:items-center">
                        <div>
                          <p className="text-xs text-muted-foreground">Current price</p>
                          <p className="mt-1 font-semibold tabular-nums">
                            {currentPrice > 0
                              ? currentPrice.toLocaleString(undefined, { style: "currency", currency: "USD" })
                              : "Unavailable"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Target price</p>
                          <div className="mt-1 flex items-baseline gap-2">
                            <p className="font-semibold tabular-nums">
                              {itemTargetPrice.toLocaleString(undefined, { style: "currency", currency: "USD" })}
                            </p>
                            {targetDifference !== null && (
                              <span className={targetDifference < 0 ? "text-xs text-destructive" : "text-xs text-primary"}>
                                {targetDifference >= 0 ? "+" : ""}{targetDifference.toFixed(1)}%
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="col-span-2 flex justify-end gap-1 sm:col-span-1">
                          <Link
                            to={`/trade/${item.symbol}`}
                            className="inline-flex h-7 items-center justify-center gap-1 rounded-lg px-2.5 text-[0.8rem] font-medium hover:bg-muted"
                          >
                            Trade <ArrowRight className="size-3.5" aria-hidden="true" />
                          </Link>
                        <Button type="button" variant="ghost" size="icon" onClick={() => beginEdit(item)} aria-label={`Edit ${item.symbol}`}>
                          <Pencil aria-hidden="true" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" onClick={() => { setDeleteId(item.id); setEditingId(null); }} aria-label={`Delete ${item.symbol}`}>
                          <Trash2 aria-hidden="true" />
                        </Button>
                        </div>
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="mt-6 space-y-4">
                      <div>
                        <label htmlFor={`target-${item.id}`} className="text-sm font-medium">Target price</label>
                        <Input id={`target-${item.id}`} type="number" min="0.01" step="any" value={editValues.targetPrice} onChange={(event) => setEditValues((current) => ({ ...current, targetPrice: event.target.value }))} className="mt-2 h-10" />
                      </div>
                      <div>
                        <label htmlFor={`notes-${item.id}`} className="text-sm font-medium">Notes</label>
                        <textarea id={`notes-${item.id}`} rows={3} maxLength={240} value={editValues.notes} onChange={(event) => setEditValues((current) => ({ ...current, notes: event.target.value }))} className="mt-2 w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setEditingId(null)}><X aria-hidden="true" />Cancel</Button>
                        <Button type="button" onClick={() => saveEdit(item)} disabled={updateMutation.isPending}><Check aria-hidden="true" />{updateMutation.isPending ? "Saving..." : "Save"}</Button>
                      </div>
                    </div>
                  ) : isDeleting ? (
                    <div className="mt-6 rounded-xl border border-destructive/30 bg-destructive/10 p-4">
                      <p className="text-sm font-medium">Remove {item.symbol} from your watchlist?</p>
                      <div className="mt-4 flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => setDeleteId(null)}>Keep</Button>
                        <Button type="button" variant="destructive" onClick={() => deleteMutation.mutate(item.id)} disabled={deleteMutation.isPending}>{deleteMutation.isPending ? "Removing..." : "Remove"}</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 grid gap-2 border-t pt-4 sm:grid-cols-[1fr_auto] sm:items-end">
                      <p className="text-sm leading-6 text-muted-foreground">{item.notes || "No trade thesis added yet."}</p>
                      <p className="text-xs text-muted-foreground sm:text-right">
                        Updated {new Date(item.updated_at).toLocaleString(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
