// Adds the assets the app supports to the assets table.
// Safe to run more than once: symbols that already exist are skipped, not changed.
import sql from "./config/database.js";

const assets = [
    { symbol: "AAPL", name: "Apple Inc.", asset_type: "STOCK", logo_url: null },
    { symbol: "TSLA", name: "Tesla, Inc.", asset_type: "STOCK", logo_url: null },
    { symbol: "NVDA", name: "NVIDIA Corporation", asset_type: "STOCK", logo_url: null },
    { symbol: "BTC", name: "Bitcoin", asset_type: "CRYPTO", logo_url: null },
    { symbol: "ETH", name: "Ethereum", asset_type: "CRYPTO", logo_url: null },
    { symbol: "XRP", name: "XRP", asset_type: "CRYPTO", logo_url: null },
];

for (const asset of assets) {
    const result = await sql`
        INSERT INTO assets (symbol, name, asset_type, logo_url)
        VALUES (${asset.symbol}, ${asset.name}, ${asset.asset_type}, ${asset.logo_url})
        ON CONFLICT (symbol) DO NOTHING
        RETURNING symbol
    `;

    console.log(result.length ? `Added ${asset.symbol}` : `Skipped ${asset.symbol} (already exists)`);
}

await sql.end();
