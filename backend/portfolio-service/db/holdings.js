import sql from "../config/database.js"

async function getHoldings(userId) {
    const holdings = await sql`
        SELECT
            holdings.id,
            holdings.asset_id,
            holdings.quantity,
            holdings.average_cost,
            holdings.updated_at,
            assets.symbol,
            assets.name,
            assets.asset_type,
            assets.logo_url,
            assets.last_price,
            assets.last_price_at
        FROM holdings
        JOIN assets ON holdings.asset_id = assets.id
        WHERE holdings.user_id = ${userId}
        ORDER BY assets.symbol
    `

    return holdings
}

export { getHoldings }
