import { Router } from "express";
import { getAccount, createNewAccount, updateAccount, getAccountCash} from "../db/account.js"
import { requireAuth } from "../middleware/auth.js"

const router = Router()
router.use(requireAuth)

router.get("/account", async (req, res) => {
    try {
        const result = await getAccountCash(req.user.id)

        if (!result) {
            return res.status(404).json({ error: "Account not found" })
        }

        res.json(result)
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch account" })
    }
})

router.get("/accounts", async (req, res) => {
    try {
        const account = await getAccount(req.user.id)
        res.json(account ? [account] : [])
    } catch (error) {
        res.status(500).json({
            error: error.message || "Internal server error"
        })
    }
})

router.get("/account/:id", async (req, res) => {
    if (req.params.id !== req.user.id) {
        return res.status(403).json({ error: "You cannot access this account" })
    }

    try {
        const result = await getAccountCash(req.user.id)
        res.json(result)
    } catch (error) {
        res.status(500).json({
            error: error.message || "Internal server error"
        })
    }
})

router.post("/account", async (req, res) => {
    try {
        const result = await createNewAccount(req.user.id)
        res.status(201).json(result)
    } catch (error) {
        console.error(error);

        if (error.code === "23505") {
            return res.status(409).json({
                error: "Account already exists"
            });
        }

        res.status(500).json({
            error: "Internal server error"
        });
    }
})

router.patch("/account", async (req, res) => {
    try {
        const result = await updateAccount(req.user.id, 20000)
        res.json(result)
    } catch (error) {
        res.send(error)
    }
})




export default router
