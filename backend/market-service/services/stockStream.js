import WebSocket from "ws"
import { ASSET_CATALOG, initializeAssets } from "../data/store.js"

const storedAssets = await initializeAssets()
const latestPrices = new Map(
    storedAssets.map((asset) => [asset.symbol, {
        price: asset.last_price,
        timestamp: asset.last_price_at
    }])
)
const stockSymbols = ASSET_CATALOG
    .filter((asset) => asset.asset_type === "STOCK")
    .map((asset) => asset.stream_symbol)
const key = process.env.ALPACA_API_KEY
const secret = process.env.ALPACA_SECRET_KEY

if (key && secret) {
    const socket = new WebSocket("wss://stream.data.alpaca.markets/v2/iex")

    socket.on("open", () => {
        socket.send(JSON.stringify({ action: "auth", key, secret }))
    })

    socket.on("message", (message) => {
        const events = JSON.parse(message.toString())

        for (const event of events) {
            if (event.T === "t") {
                latestPrices.set(event.S, {
                    price: event.p,
                    timestamp: event.t
                })
            }

            if (event.T === "success" && event.msg === "authenticated") {
                socket.send(JSON.stringify({
                    action: "subscribe",
                    trades: stockSymbols
                }))
            }
        }
    })

    socket.on("error", (error) => {
        console.error("Alpaca WebSocket error:", error.message)
    })

    socket.on("close", () => {
        console.log("Disconnected from Alpaca")
    })
} else {
    console.log("Alpaca keys not configured; using seeded stock prices.")
}

export { latestPrices }
