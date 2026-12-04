import express from "express"
import cors from "cors"
import swaggerUi from "swagger-ui-express"
import YAML from "yamljs"
import { fileURLToPath } from "node:url"
import {
    DEMO_USER_ID,
    createWatchlistItem,
    createOrder,
    deleteWatchlistItem,
    getAccountCash,
    getHoldings,
    getTransactions,
    getWatchlist,
    getWatchlistItem,
    updateWatchlistItem
} from "./data/store.js"

const app = express()
const port = process.env.PORT || 4002
const marketServiceUrl = process.env.MARKET_SERVICE_URL || "http://localhost:4001"
const serviceApiKey = process.env.SERVICE_API_KEY || "local-development-key"
const serviceHeaders = { "x-api-key": serviceApiKey }
const openapiDocument = YAML.load(fileURLToPath(new URL("./openapi.yaml", import.meta.url)))

app.use(cors())
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapiDocument, { explorer: true }))

app.get("/health", (req, res) => {
    res.json({ status: "up", service: "portfolio" })
})

app.use((req, res, next) => {
    if (req.headers["x-api-key"] !== serviceApiKey) {
        return res.status(401).json({ error: "Invalid API key" })
    }

    next()
})

app.use(express.json())

function readNumber(value) {
    return typeof value === "number" || typeof value === "string" ? Number(value) : NaN
}

async function getLatestPrices() {
    try {
        const response = await fetch(`${marketServiceUrl}/api/assets/live`, {
            headers: serviceHeaders,
            signal: AbortSignal.timeout(4000)
        })

        if (!response.ok) return new Map()

        const prices = await response.json()
        return new Map(prices.map((price) => [price.symbol, price]))
    } catch (error) {
        console.error("Failed to reach market service:", error.message)
        return new Map()
    }
}

async function getAssetById(assetId) {
    try {
        const response = await fetch(`${marketServiceUrl}/api/assets/${assetId}`, {
            headers: serviceHeaders,
            signal: AbortSignal.timeout(4000)
        })
        if (response.status === 404) return null
        if (response.ok) return await response.json()
    } catch (error) {
        console.error("Failed to reach market service:", error.message)
    }
    throw new Error("MARKET_SERVICE_UNAVAILABLE")
}

app.get("/api/account", async (req, res) => {
    try {
        const account = await getAccountCash(DEMO_USER_ID)
        if (!account) return res.status(404).json({ error: "Account not found" })
        res.json(account)
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch account" })
    }
})

app.get("/api/holdings", async (req, res) => {
    try {
        const holdings = await getHoldings(DEMO_USER_ID)
        const latestPrices = await getLatestPrices()
        const result = holdings.map((holding) => {
            const livePrice = latestPrices.get(holding.symbol)
            return {
                ...holding,
                last_price: livePrice?.last_price ?? holding.last_price,
                last_price_at: livePrice?.last_price_at ?? holding.last_price_at
            }
        })
        res.json(result)
    } catch (error) {
        res.status(500).json({ error: "Failed to retrieve holdings" })
    }
})

app.get("/api/transactions", async (req, res) => {
    try {
        res.json(await getTransactions(DEMO_USER_ID))
    } catch (error) {
        res.status(500).json({ error: "Failed to retrieve transactions" })
    }
})

app.get("/api/watchlist", async (req, res) => {
    try {
        res.json(await getWatchlist(DEMO_USER_ID))
    } catch (error) {
        console.error("Failed to retrieve watchlist:", error)
        res.status(500).json({ error: "Failed to retrieve watchlist" })
    }
})

app.get("/api/watchlist/:id", async (req, res) => {
    try {
        const item = await getWatchlistItem(DEMO_USER_ID, req.params.id)
        if (!item) return res.status(404).json({ error: "Watchlist item not found" })
        res.json(item)
    } catch (error) {
        console.error("Failed to retrieve watchlist item:", error)
        res.status(500).json({ error: "Failed to retrieve watchlist item" })
    }
})

app.post("/api/watchlist", async (req, res) => {
    const { assetId: requestedAsset, targetPrice: requestedPrice, notes: requestedNotes = "" } = req.body ?? {}
    const assetId = readNumber(requestedAsset)
    const targetPrice = readNumber(requestedPrice)

    if (!Number.isSafeInteger(assetId) || assetId <= 0) {
        return res.status(400).json({ error: "Invalid asset" })
    }
    if (!Number.isFinite(targetPrice) || targetPrice <= 0) {
        return res.status(400).json({ error: "Target price must be greater than zero" })
    }
    if (typeof requestedNotes !== "string") {
        return res.status(400).json({ error: "Notes must be text" })
    }
    const notes = requestedNotes.trim()
    if (notes.length > 240) {
        return res.status(400).json({ error: "Notes must be 240 characters or fewer" })
    }

    try {
        const asset = await getAssetById(assetId)
        if (!asset) return res.status(404).json({ error: "Asset not found" })

        const item = await createWatchlistItem(
            DEMO_USER_ID,
            asset,
            targetPrice,
            notes
        )
        res.status(201).json(item)
    } catch (error) {
        if (error.message === "WATCHLIST_ITEM_EXISTS") {
            return res.status(409).json({ error: "Asset is already on the watchlist" })
        }
        if (error.message === "MARKET_SERVICE_UNAVAILABLE") {
            return res.status(503).json({ error: "Market service is temporarily unavailable" })
        }

        console.error("Failed to create watchlist item:", error)
        res.status(500).json({ error: "Failed to create watchlist item" })
    }
})

app.patch("/api/watchlist/:id", async (req, res) => {
    const body = req.body ?? {}
    const hasTargetPrice = Object.hasOwn(body, "targetPrice")
    const hasNotes = Object.hasOwn(body, "notes")

    if (!hasTargetPrice && !hasNotes) {
        return res.status(400).json({ error: "Provide a targetPrice or notes to update" })
    }

    const updates = {}
    if (hasTargetPrice) {
        const targetPrice = readNumber(body.targetPrice)
        if (!Number.isFinite(targetPrice) || targetPrice <= 0) {
            return res.status(400).json({ error: "Target price must be greater than zero" })
        }
        updates.targetPrice = targetPrice
    }

    if (hasNotes) {
        if (typeof body.notes !== "string") {
            return res.status(400).json({ error: "Notes must be text" })
        }
        const notes = body.notes.trim()
        if (notes.length > 240) {
            return res.status(400).json({ error: "Notes must be 240 characters or fewer" })
        }
        updates.notes = notes
    }

    try {
        const item = await updateWatchlistItem(DEMO_USER_ID, req.params.id, updates)
        if (!item) return res.status(404).json({ error: "Watchlist item not found" })
        res.json(item)
    } catch (error) {
        console.error("Failed to update watchlist item:", error)
        res.status(500).json({ error: "Failed to update watchlist item" })
    }
})

app.delete("/api/watchlist/:id", async (req, res) => {
    try {
        const deleted = await deleteWatchlistItem(DEMO_USER_ID, req.params.id)
        if (!deleted) return res.status(404).json({ error: "Watchlist item not found" })
        res.status(204).end()
    } catch (error) {
        console.error("Failed to delete watchlist item:", error)
        res.status(500).json({ error: "Failed to delete watchlist item" })
    }
})

app.post("/api/orders", async (req, res) => {
    const body = req.body ?? {}
    const assetId = readNumber(body.assetId)
    const type = typeof body.type === "string" ? body.type.toUpperCase() : ""
    const quantity = readNumber(body.quantity)

    if (!Number.isSafeInteger(assetId) || assetId <= 0) {
        return res.status(400).json({ error: "Invalid asset" })
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
        return res.status(400).json({ error: "Quantity must be greater than zero" })
    }
    if (type !== "BUY" && type !== "SELL") {
        return res.status(400).json({ error: "Type must be BUY or SELL" })
    }

    try {
        const asset = await getAssetById(assetId)
        if (!asset) return res.status(404).json({ error: "Asset not found" })

        const latestPrices = await getLatestPrices()
        const livePrice = latestPrices.get(asset.symbol)?.last_price
        const price = Number(livePrice ?? asset.last_price)

        if (!Number.isFinite(price) || price <= 0) {
            return res.status(409).json({ error: "Asset price is not available" })
        }
        if (!Number.isFinite(quantity * price)) {
            return res.status(400).json({ error: "Order total is too large" })
        }

        const order = await createOrder(DEMO_USER_ID, asset, type, quantity, price)
        res.status(201).json(order)
    } catch (error) {
        const errors = {
            ACCOUNT_NOT_FOUND: [404, "Account not found"],
            INSUFFICIENT_FUNDS: [409, "Insufficient cash balance"],
            INSUFFICIENT_HOLDINGS: [409, "Insufficient holdings"],
            MARKET_SERVICE_UNAVAILABLE: [503, "Market service is temporarily unavailable"]
        }
        const known = errors[error.message]
        if (known) return res.status(known[0]).json({ error: known[1] })

        console.error("Failed to create order:", error)
        res.status(500).json({ error: "Failed to create order" })
    }
})

app.use((_req, res) => res.status(404).json({ error: "Not found" }))
app.use((error, _req, res, _next) => {
    if (error.type === "entity.parse.failed") {
        return res.status(400).json({ error: "Request body must contain valid JSON" })
    }
    if (error.status === 400) return res.status(400).json({ error: "Invalid request" })
    if (error.status === 413) return res.status(413).json({ error: "Request body is too large" })
    if (error.status === 415) return res.status(415).json({ error: "Unsupported request encoding" })
    console.error("Portfolio request failed:", error.message)
    res.status(500).json({ error: "Something went wrong" })
})

app.listen(port, () => {
    console.log(`Portfolio Service listening on port ${port}`)
})
