const router = require("express").Router();
const { authenticateUser } = require("../middleware/authenticate");
const { allowedTo } = require("../middleware/allowedTo");
import { logAction } from "../utils/auditLogger";

router.use(authenticateUser);

router.get("/", allowedTo("admin"), async (req: any, res: any) => {
    try {
        const auditLogs = await require("../models/AuditLog").find().populate("userId", "fName email role");
        await logAction("audit_logs.read", req.user._id, req.ip, {
            count: auditLogs.length
        });
        res.status(200).json(auditLogs);
    } catch (error) {
        console.error("Error fetching audit logs:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

module.exports = router;