import { randomUUID } from "node:crypto"
import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { Low } from "lowdb"
import { JSONFile } from "lowdb/node"

export const DEMO_USER_ID = "demo-user"

const databaseFile = fileURLToPath(new URL("./db.json", import.meta.url))
mkdirSync(dirname(databaseFile), { recursive: true })

const emptyDatabase = { accounts: [], holdings: [], transactions: [], watchlist: [] }
const db = new Low(new JSONFile(databaseFile), emptyDatabase)
await db.read()

// Older local database files predate the watchlist resource.
db.data.watchlist ??= []

export async function getAccountCash(userId) {
    await db.read()
    const account = db.data.accounts.find((candidate) => candidate.user_id === userId)
    return account ? { cash_balance: account.cash_balance } : null
}

export async function getHoldings(userId) {
    await db.read()
    return db.data.holdings
        .filter((holding) => holding.user_id === userId)
        .sort((a, b) => a.symbol.localeCompare(b.symbol))
}

export async function getTransactions(userId) {
    await db.read()
    return db.data.transactions
        .filter((transaction) => transaction.user_id === userId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export async function getWatchlist(userId) {
    await db.read()
    db.data.watchlist ??= []
    return db.data.watchlist
        .filter((item) => item.user_id === userId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export async function getWatchlistItem(userId, itemId) {
    await db.read()
    db.data.watchlist ??= []
    return db.data.watchlist.find(
        (item) => item.user_id === userId && item.id === itemId
    ) ?? null
}

export async function createWatchlistItem(userId, asset, targetPrice, notes) {
    await db.read()
    db.data.watchlist ??= []

    const duplicate = db.data.watchlist.some(
        (item) => item.user_id === userId && item.asset_id === asset.id
    )
    if (duplicate) throw new Error("WATCHLIST_ITEM_EXISTS")

    const now = new Date().toISOString()
    const item = {
        id: randomUUID(),
        user_id: userId,
        asset_id: asset.id,
        symbol: asset.symbol,
        name: asset.name,
        asset_type: asset.asset_type,
        logo_url: asset.logo_url,
        target_price: targetPrice,
        notes,
        created_at: now,
        updated_at: now
    }

    db.data.watchlist.push(item)
    await db.write()
    return item
}

export async function updateWatchlistItem(userId, itemId, updates) {
    await db.read()
    db.data.watchlist ??= []

    const item = db.data.watchlist.find(
        (candidate) => candidate.user_id === userId && candidate.id === itemId
    )
    if (!item) return null

    if (updates.targetPrice !== undefined) item.target_price = updates.targetPrice
    if (updates.notes !== undefined) item.notes = updates.notes
    item.updated_at = new Date().toISOString()

    await db.write()
    return item
}

export async function deleteWatchlistItem(userId, itemId) {
    await db.read()
    db.data.watchlist ??= []

    const index = db.data.watchlist.findIndex(
        (item) => item.user_id === userId && item.id === itemId
    )
    if (index === -1) return false

    db.data.watchlist.splice(index, 1)
    await db.write()
    return true
}

export async function createOrder(userId, asset, type, quantity, price) {
    await db.read()

    const account = db.data.accounts.find((candidate) => candidate.user_id === userId)
    if (!account) throw new Error("ACCOUNT_NOT_FOUND")

    const holdingIndex = db.data.holdings.findIndex(
        (holding) => holding.user_id === userId && holding.asset_id === asset.id
    )
    const holding = db.data.holdings[holdingIndex]
    const totalAmount = quantity * price
    const now = new Date().toISOString()
    let realizedPnl = null

    if (type === "BUY") {
        if (account.cash_balance < totalAmount) throw new Error("INSUFFICIENT_FUNDS")

        account.cash_balance -= totalAmount

        if (holding) {
            const newQuantity = holding.quantity + quantity
            holding.average_cost = (
                holding.quantity * holding.average_cost + totalAmount
            ) / newQuantity
            holding.quantity = newQuantity
            holding.last_price = price
            holding.last_price_at = now
            holding.updated_at = now
        } else {
            db.data.holdings.push({
                id: randomUUID(),
                user_id: userId,
                asset_id: asset.id,
                symbol: asset.symbol,
                name: asset.name,
                asset_type: asset.asset_type,
                logo_url: asset.logo_url,
                quantity,
                average_cost: price,
                last_price: price,
                last_price_at: now,
                updated_at: now
            })
        }
    } else {
        if (!holding || holding.quantity < quantity) {
            throw new Error("INSUFFICIENT_HOLDINGS")
        }

        account.cash_balance += totalAmount
        realizedPnl = (price - holding.average_cost) * quantity
        holding.quantity -= quantity

        if (holding.quantity === 0) {
            db.data.holdings.splice(holdingIndex, 1)
        } else {
            holding.last_price = price
            holding.last_price_at = now
            holding.updated_at = now
        }
    }

    const order = {
        id: randomUUID(),
        user_id: userId,
        asset_id: asset.id,
        symbol: asset.symbol,
        name: asset.name,
        logo_url: asset.logo_url,
        type,
        quantity,
        price_per_unit: price,
        total_amount: totalAmount,
        realized_pnl: realizedPnl,
        created_at: now
    }

    db.data.transactions.push(order)
    await db.write()
    return order
}

export async function seedDemoAccount() {
    const now = new Date().toISOString()
    db.data = {
        accounts: [{
            user_id: DEMO_USER_ID,
            cash_balance: 10000,
            created_at: now
        }],
        holdings: [],
        transactions: [],
        watchlist: [
            {
                id: randomUUID(),
                user_id: DEMO_USER_ID,
                asset_id: 1,
                symbol: "AAPL",
                name: "Apple",
                asset_type: "STOCK",
                logo_url: "",
                target_price: 250,
                notes: "Watch for a move above the recent range.",
                created_at: now,
                updated_at: now
            },
            {
                id: randomUUID(),
                user_id: DEMO_USER_ID,
                asset_id: 13,
                symbol: "BTC",
                name: "Bitcoin",
                asset_type: "CRYPTO",
                logo_url: "",
                target_price: 100000,
                notes: "Track momentum near the six-figure level.",
                created_at: now,
                updated_at: now
            }
        ]
    }

    await db.write()
}
