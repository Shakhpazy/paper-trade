import { randomUUID } from "node:crypto"
import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { Low } from "lowdb"
import { JSONFile } from "lowdb/node"

export const DEMO_USER_ID = "demo-user"

const databaseFile = fileURLToPath(new URL("./db.json", import.meta.url))
mkdirSync(dirname(databaseFile), { recursive: true })

const emptyDatabase = { accounts: [], holdings: [], transactions: [] }
const db = new Low(new JSONFile(databaseFile), emptyDatabase)
await db.read()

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
    db.data = {
        accounts: [{
            user_id: DEMO_USER_ID,
            cash_balance: 10000,
            created_at: new Date().toISOString()
        }],
        holdings: [],
        transactions: []
    }

    await db.write()
}
