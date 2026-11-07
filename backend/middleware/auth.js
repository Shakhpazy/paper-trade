import supabase from "../config/supabase.js"

async function VerifySession(token) {
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
        return null;
    }

    return data.user;
}

async function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization
    const token = authHeader?.startsWith("Bearer ")
        ? authHeader.slice(7)
        : null

    if (!token) {
        return res.status(401).json({ error: "Authentication required" })
    }

    let user

    try {
        user = await VerifySession(token)
    } catch (error) {
        console.error("Failed to verify session:", error)
        return res.status(500).json({ error: "Failed to verify session" })
    }

    if (!user) {
        return res.status(401).json({ error: "Invalid or expired session" })
    }

    req.user = user
    next()
}

export { VerifySession, requireAuth }
export default VerifySession
