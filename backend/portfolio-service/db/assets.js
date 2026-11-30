import sql from "../config/database.js";


async function getAssetById(assetId) {
    const result = await sql`
        SELECT *
        FROM assets
        WHERE id = ${assetId}
    `

    return result[0] ?? null
}

export { getAssetById };
