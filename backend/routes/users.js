import { Router } from "express";
import { getUserById } from "../db/users.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth)

router.get('/users', async (req, res) => {
    try {
        const user = await getUserById(req.user.id);

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        res.json(user);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch user" });
    }
})

export default router
