import express from "express"
import cors from "cors"
import swaggerUi from "swagger-ui-express"
import YAML from "yamljs"
import { fileURLToPath } from "node:url"
import { latestPrices } from "./services/stockStream.js"
import "./services/cryptoStream.js"
import { getAssets, getAssetById, updateAssetPrice } from "./data/store.js"

const app = express()
const port = process.env.PORT || 4001
const serviceApiKey = process.env.SERVICE_API_KEY || "local-development-key"
const openapiDocument = YAML.load(fileURLToPath(new URL("./openapi.yaml", import.meta.url)))

app.use(cors())
app.use(express.json())
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapiDocument, { explorer: true }))

app.get("/health", (req, res) => {
    res.json({ status: "up", service: "market" })
})

app.use("/api", (req, res, next) => {
    if (req.headers["x-api-key"] !== serviceApiKey) {
        return res.status(401).json({ error: "Invalid API key" })
    }

    next()
})

app.get("/api/assets", async (req, res) => {
    try {
        res.json(await getAssets())
    } catch (error) {
        console.error("Failed to retrieve assets:", error)
        res.status(500).json({ error: "Failed to retrieve assets" })
    }
})

app.get("/api/assets/live", (req, res) => {
    const prices = Array.from(latestPrices, ([symbol, price]) => ({
        symbol,
        last_price: price.price,
        last_price_at: price.timestamp
    }))

    res.json(prices)
})

app.get("/api/assets/live/:symbol", (req, res) => {
    const symbol = req.params.symbol.toUpperCase()
    const livePrice = latestPrices.get(symbol)

    if (!livePrice) {
        return res.status(404).json({ error: "Live price not available" })
    }

    res.json({
        symbol,
        last_price: livePrice.price,
        last_price_at: livePrice.timestamp
    })
})

app.get("/api/assets/:id", async (req, res) => {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: "Invalid asset ID" })
    }

    const asset = await getAssetById(id)

    if (!asset) {
        return res.status(404).json({ error: "Asset not found" })
    }

    res.json(asset)
})

async function saveLatestPrices() {
    for (const [symbol, data] of latestPrices) {
        try {
            await updateAssetPrice(symbol, data.price, data.timestamp)
        } catch (error) {
            console.error(`Failed to update ${symbol}:`, error)
        }
    }
}

setInterval(saveLatestPrices, 60000)

app.listen(port, () => {
    console.log(`Market Service listening on port ${port}`)
})
