// Live prices now live in the market service, so ask it over HTTP
const MARKET_SERVICE_URL = process.env.MARKET_SERVICE_URL || "http://localhost:4001"

// Returns a Map of symbol -> { price, timestamp }, the same shape as the old latestPrices.
// If the market service is down this returns an empty Map, so routes fall back to the database price.
async function getLatestPrices() {
    try {
        const response = await fetch(`${MARKET_SERVICE_URL}/api/assets/live`, {
            headers: { "x-service-key": process.env.SERVICE_API_KEY }
        })

        if (!response.ok) {
            return new Map()
        }

        const prices = await response.json()

        return new Map(prices.map((price) => [
            price.symbol,
            { price: price.last_price, timestamp: price.last_price_at }
        ]))
    } catch (error) {
        console.error("Failed to reach market service:", error.message)
        return new Map()
    }
}

export { getLatestPrices }
