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

    const user = await VerifySession(token)

    if (!user) {
        return res.status(401).json({ error: "Invalid or expired session" })
    }

    req.user = user
    next()
}

export { VerifySession, requireAuth }
export default VerifySession
