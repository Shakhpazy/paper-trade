import { Router } from "express"
import { getAssetById } from "../db/assets.js"
import { createOrder } from "../db/transactions.js"
import { requireAuth } from "../middleware/auth.js"
import { latestPrices } from "../services/stockStream.js"

const router = Router()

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
