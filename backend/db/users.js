import sql from "../config/database.js"

async function getUserById(userId) {
    const result = await sql`
    SELECT id, email, created_at
    FROM auth.users
    WHERE id = ${userId}
    `;

    return result[0] ?? null
}







export { getUserById }
