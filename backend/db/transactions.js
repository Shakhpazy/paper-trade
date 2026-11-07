import sql from "../config/database.js"

async function getTransactions(userId) {
    const transactions = await sql`
        SELECT
            transactions.id,
            transactions.asset_id,
            transactions.type,
            transactions.quantity,
            transactions.price_per_unit,
            transactions.total_amount,
            transactions.realized_pnl,
            transactions.created_at,
            assets.symbol,
            assets.name,
            assets.logo_url
        FROM transactions
        JOIN assets ON transactions.asset_id = assets.id
        WHERE transactions.user_id = ${userId}
        ORDER BY transactions.created_at DESC
    `

    return transactions
}

async function createOrder(userId, assetId, type, quantity, price) {
    return sql.begin(async (transaction) => {
        const accounts = await transaction`
            SELECT cash_balance
            FROM accounts
            WHERE user_id = ${userId}
            FOR UPDATE
        `
        const account = accounts[0]

        if (!account) {
            throw new Error("ACCOUNT_NOT_FOUND")
        }

        const assets = await transaction`
            SELECT id
            FROM assets
            WHERE id = ${assetId}
        `

        if (!assets[0]) {
            throw new Error("ASSET_NOT_FOUND")
        }

        const holdings = await transaction`
            SELECT id, quantity, average_cost
            FROM holdings
            WHERE user_id = ${userId} AND asset_id = ${assetId}
            FOR UPDATE
        `
        const holding = holdings[0]
        const totalAmount = quantity * price
        let realizedPnl = null

        if (type === "BUY") {
            const cashBalance = Number(account.cash_balance)

            if (cashBalance < totalAmount) {
                throw new Error("INSUFFICIENT_FUNDS")
            }

            await transaction`
                UPDATE accounts
                SET cash_balance = cash_balance - ${totalAmount}
                WHERE user_id = ${userId}
            `

            if (holding) {
                const currentQuantity = Number(holding.quantity)
                const currentAverage = Number(holding.average_cost)
                const newQuantity = currentQuantity + quantity
                const newAverage = (
                    (currentQuantity * currentAverage) + totalAmount
                ) / newQuantity

                await transaction`
                    UPDATE holdings
                    SET
                        quantity = ${newQuantity},
                        average_cost = ${newAverage},
                        updated_at = NOW()
                    WHERE id = ${holding.id}
                `
            } else {
                await transaction`
                    INSERT INTO holdings (user_id, asset_id, quantity, average_cost)
                    VALUES (${userId}, ${assetId}, ${quantity}, ${price})
                `
            }
        }

        if (type === "SELL") {
            if (!holding || Number(holding.quantity) < quantity) {
                throw new Error("INSUFFICIENT_HOLDINGS")
            }

            const remainingQuantity = Number(holding.quantity) - quantity
            realizedPnl = (price - Number(holding.average_cost)) * quantity

            await transaction`
                UPDATE accounts
                SET cash_balance = cash_balance + ${totalAmount}
                WHERE user_id = ${userId}
            `

            if (remainingQuantity === 0) {
                await transaction`
                    DELETE FROM holdings
                    WHERE id = ${holding.id}
                `
            } else {
                await transaction`
                    UPDATE holdings
                    SET
                        quantity = ${remainingQuantity},
                        updated_at = NOW()
                    WHERE id = ${holding.id}
                `
            }
        }

        const result = await transaction`
            INSERT INTO transactions (
                user_id,
                asset_id,
                type,
                quantity,
                price_per_unit,
                total_amount,
                realized_pnl
            )
            VALUES (
                ${userId},
                ${assetId},
                ${type},
                ${quantity},
                ${price},
                ${totalAmount},
                ${realizedPnl}
            )
            RETURNING *
        `

        return result[0]
    })
}

export { getTransactions, createOrder }
