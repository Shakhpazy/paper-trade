import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { Low } from "lowdb"
import { JSONFile } from "lowdb/node"

const databaseFile = fileURLToPath(new URL("./db.json", import.meta.url))
mkdirSync(dirname(databaseFile), { recursive: true })

const db = new Low(new JSONFile(databaseFile), { assets: [] })
await db.read()

// This is the complete supported asset list. Streams update these records only.
export const ASSET_CATALOG = [
    { id: 1, symbol: "AAPL", name: "Apple", asset_type: "STOCK", fallback_price: 352.27, stream_symbol: "AAPL", logo_url: "https://cdn.simpleicons.org/apple/111827/F9FAFB" },
    { id: 2, symbol: "TSLA", name: "Tesla", asset_type: "STOCK", fallback_price: 349.02, stream_symbol: "TSLA", logo_url: "https://cdn.simpleicons.org/tesla" },
    { id: 3, symbol: "NVDA", name: "NVIDIA", asset_type: "STOCK", fallback_price: 132.82, stream_symbol: "NVDA", logo_url: "https://cdn.simpleicons.org/nvidia" },
    { id: 4, symbol: "MSFT", name: "Microsoft", asset_type: "STOCK", fallback_price: 457.89, stream_symbol: "MSFT", logo_url: "https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" },
    { id: 5, symbol: "AMZN", name: "Amazon", asset_type: "STOCK", fallback_price: 257.55, stream_symbol: "AMZN", logo_url: "https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg" },
    { id: 6, symbol: "GOOGL", name: "Alphabet", asset_type: "STOCK", fallback_price: 282.54, stream_symbol: "GOOGL", logo_url: "https://cdn.simpleicons.org/google" },
    { id: 7, symbol: "META", name: "Meta Platforms", asset_type: "STOCK", fallback_price: 651.17, stream_symbol: "META", logo_url: "https://cdn.simpleicons.org/meta" },
    { id: 8, symbol: "NFLX", name: "Netflix", asset_type: "STOCK", fallback_price: 59.94, stream_symbol: "NFLX", logo_url: "https://cdn.simpleicons.org/netflix" },
    { id: 9, symbol: "AMD", name: "Advanced Micro Devices", asset_type: "STOCK", fallback_price: 437.85, stream_symbol: "AMD", logo_url: "https://cdn.simpleicons.org/amd/111827/F9FAFB" },
    { id: 10, symbol: "INTC", name: "Intel", asset_type: "STOCK", fallback_price: 57.55, stream_symbol: "INTC", logo_url: "https://cdn.simpleicons.org/intel" },
    { id: 11, symbol: "COIN", name: "Coinbase", asset_type: "STOCK", fallback_price: 107.39, stream_symbol: "COIN", logo_url: "https://cdn.simpleicons.org/coinbase" },
    { id: 12, symbol: "PYPL", name: "PayPal", asset_type: "STOCK", fallback_price: 56.81, stream_symbol: "PYPL", logo_url: "https://cdn.simpleicons.org/paypal" },
    { id: 13, symbol: "BTC", name: "Bitcoin", asset_type: "CRYPTO", fallback_price: 91000, stream_symbol: "BTCUSDT", logo_url: "https://cdn.simpleicons.org/bitcoin" },
    { id: 14, symbol: "ETH", name: "Ethereum", asset_type: "CRYPTO", fallback_price: 3100, stream_symbol: "ETHUSDT", logo_url: "https://cdn.simpleicons.org/ethereum" },
    { id: 15, symbol: "XRP", name: "XRP", asset_type: "CRYPTO", fallback_price: 2.2, stream_symbol: "XRPUSDT", logo_url: "https://cdn.simpleicons.org/xrp/111827/F9FAFB" },
    { id: 16, symbol: "SOL", name: "Solana", asset_type: "CRYPTO", fallback_price: 210, stream_symbol: "SOLUSDT", logo_url: "https://cdn.simpleicons.org/solana" },
    { id: 17, symbol: "ADA", name: "Cardano", asset_type: "CRYPTO", fallback_price: 0.8, stream_symbol: "ADAUSDT", logo_url: "https://cdn.simpleicons.org/cardano" },
    { id: 18, symbol: "DOGE", name: "Dogecoin", asset_type: "CRYPTO", fallback_price: 0.32, stream_symbol: "DOGEUSDT", logo_url: "https://cdn.simpleicons.org/dogecoin" },
    { id: 19, symbol: "DOT", name: "Polkadot", asset_type: "CRYPTO", fallback_price: 6.5, stream_symbol: "DOTUSDT", logo_url: "https://cdn.simpleicons.org/polkadot" },
    { id: 20, symbol: "LINK", name: "Chainlink", asset_type: "CRYPTO", fallback_price: 22, stream_symbol: "LINKUSDT", logo_url: "https://cdn.simpleicons.org/chainlink" }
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
