const router = require("express").Router();
const { authenticateUser } = require("../middleware/authenticate");
const { allowedTo } = require("../middleware/allowedTo");
import { logAction } from "../utils/auditLogger";
import { formatDateForAppTimeZone } from "../utils/dateFormatting";

router.use(authenticateUser);

router.get("/", allowedTo("admin"), async (req: any, res: any) => {
    try {
        const auditLogs = await require("../models/AuditLog").find().populate("userId", "fName email role");
        await logAction("audit_logs.read", req.user._id, req.ip, {
            count: auditLogs.length
        });
        res.status(200).json(auditLogs.map((auditLog: any) => ({
            ...auditLog.toObject(),
            createdAt: formatDateForAppTimeZone(auditLog.createdAt),
            updatedAt: formatDateForAppTimeZone(auditLog.updatedAt)
        })));
    } catch (error) {
        console.error("Error fetching audit logs:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});

module.exports = router;