import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { Low } from "lowdb"
import { JSONFile } from "lowdb/node"

const databaseFile = fileURLToPath(new URL("./db.json", import.meta.url))
mkdirSync(dirname(databaseFile), { recursive: true })

const db = new Low(new JSONFile(databaseFile), { assets: [] })
await db.read()

function createIcon(symbol, color) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${color}"/><text x="32" y="38" fill="white" font-family="Arial,sans-serif" font-size="16" font-weight="700" text-anchor="middle">${symbol}</text></svg>`
    return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

// This is the complete supported asset list. Streams update these records only.
export const ASSET_CATALOG = [
    { id: 1, symbol: "AAPL", name: "Apple", asset_type: "STOCK", fallback_price: 235, stream_symbol: "AAPL", logo_url: createIcon("AAPL", "#4b5563") },
    { id: 2, symbol: "TSLA", name: "Tesla", asset_type: "STOCK", fallback_price: 440, stream_symbol: "TSLA", logo_url: createIcon("TSLA", "#e82127") },
    { id: 3, symbol: "NVDA", name: "NVIDIA", asset_type: "STOCK", fallback_price: 180, stream_symbol: "NVDA", logo_url: createIcon("NVDA", "#76b900") },
    { id: 4, symbol: "BTC", name: "Bitcoin", asset_type: "CRYPTO", fallback_price: 91000, stream_symbol: "BTCUSDT", logo_url: createIcon("BTC", "#f7931a") },
    { id: 5, symbol: "ETH", name: "Ethereum", asset_type: "CRYPTO", fallback_price: 3100, stream_symbol: "ETHUSDT", logo_url: createIcon("ETH", "#627eea") },
    { id: 6, symbol: "XRP", name: "XRP", asset_type: "CRYPTO", fallback_price: 2.2, stream_symbol: "XRPUSDT", logo_url: createIcon("XRP", "#23292f") }
]

export function createFallbackAssets(timestamp = new Date().toISOString()) {
    return ASSET_CATALOG.map((asset) => ({
        id: asset.id,
        symbol: asset.symbol,
        name: asset.name,
        asset_type: asset.asset_type,
        logo_url: asset.logo_url,
        last_price: asset.fallback_price,
        last_price_at: timestamp,
        created_at: timestamp
    }))
}

export async function initializeAssets() {
    await db.read()
    const existingBySymbol = new Map(
        db.data.assets.map((asset) => [asset.symbol, asset])
    )
    const now = new Date().toISOString()

    // Preserve saved prices for supported assets while removing unsupported ones.
    db.data.assets = createFallbackAssets(now).map((fallback) => {
        const existing = existingBySymbol.get(fallback.symbol)
        if (!existing) return fallback

        return {
            ...fallback,
            last_price: existing.last_price,
            last_price_at: existing.last_price_at,
            created_at: existing.created_at
        }
    })

    await db.write()
    return db.data.assets
}

export async function getAssets() {
    await db.read()
    return [...db.data.assets].sort((a, b) => a.symbol.localeCompare(b.symbol))
}

export async function getAssetById(assetId) {
    await db.read()
    return db.data.assets.find((asset) => asset.id === assetId) ?? null
}

export async function updateAssetPrice(symbol, price, timestamp) {
    await db.read()
    const asset = db.data.assets.find((candidate) => candidate.symbol === symbol)

    if (!asset || asset.last_price_at >= timestamp) return asset ?? null

    asset.last_price = price
    asset.last_price_at = timestamp
    await db.write()
    return asset
}

export async function replaceAssets(assets) {
    db.data.assets = assets
    await db.write()
}
