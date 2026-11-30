// Only accept requests that come through the API Gateway (or another service) with the shared key
function requireServiceKey(req, res, next) {
    const serviceKey = process.env.SERVICE_API_KEY

    if (!serviceKey || req.headers["x-service-key"] !== serviceKey) {
        return res.status(401).json({ error: "Invalid service key" })
    }

    next()
}

export { requireServiceKey }
