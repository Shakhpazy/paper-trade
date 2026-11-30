import { Router } from "express"
import { getAssetById } from "../db/assets.js"
import { getHoldings } from "../db/holdings.js"
import { getTransactions, createOrder } from "../db/transactions.js"
import { requireAuth } from "../middleware/auth.js"
import { getLatestPrices } from "../services/marketService.js"

const router = Router()

router.get("/holdings", requireAuth, async (req, res) => {
    try {
        const holdings = await getHoldings(req.user.id)
        const latestPrices = await getLatestPrices()
        const result = holdings.map((holding) => {
            const livePrice = latestPrices.get(holding.symbol)

            return {
                ...holding,
                last_price: livePrice?.price ?? holding.last_price,
                last_price_at: livePrice?.timestamp ?? holding.last_price_at
            }
        })

        res.json(result)
    } catch (error) {
        console.error("Failed to retrieve holdings:", error)
        res.status(500).json({ error: "Failed to retrieve holdings" })
    }
})

router.get("/transactions", requireAuth, async (req, res) => {
    try {
        const transactions = await getTransactions(req.user.id)
        res.json(transactions)
    } catch (error) {
        console.error("Failed to retrieve transactions:", error)
        res.status(500).json({ error: "Failed to retrieve transactions" })
    }
})

router.post("/orders", requireAuth, async (req, res) => {
    const assetId = Number(req.body.assetId)
    const type = String(req.body.type).toUpperCase()
    const quantity = Number(req.body.quantity)

    if (!Number.isInteger(assetId) || assetId <= 0) {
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

        if (!asset) {
            return res.status(404).json({ error: "Asset not found" })
        }

        const latestPrices = await getLatestPrices()
        const livePrice = latestPrices.get(asset.symbol)?.price
        const price = Number(livePrice ?? asset.last_price)

        if (!Number.isFinite(price) || price <= 0) {
            return res.status(409).json({ error: "Asset price is not available" })
        }

        const order = await createOrder(
            req.user.id,
            assetId,
            type,
            quantity,
            price
        )

        res.status(201).json(order)
    } catch (error) {
        if (error.message === "ACCOUNT_NOT_FOUND") {
            return res.status(404).json({ error: "Account not found" })
        }

        if (error.message === "ASSET_NOT_FOUND") {
            return res.status(404).json({ error: "Asset not found" })
        }

        if (error.message === "INSUFFICIENT_FUNDS") {
            return res.status(409).json({ error: "Insufficient cash balance" })
        }

        if (error.message === "INSUFFICIENT_HOLDINGS") {
            return res.status(409).json({ error: "Insufficient holdings" })
        }

        console.error("Failed to create order:", error)
        res.status(500).json({ error: "Failed to create order" })
    }
})

export default router
