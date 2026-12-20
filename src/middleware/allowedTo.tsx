import type { RequestHandler } from "express";
import { logAction } from "../utils/auditLogger";

type UserRole = "user" | "student" | "instructor" | "admin";

const allowedTo = (...roles: UserRole[]): RequestHandler => async (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        });
    }

    if (!roles.includes(req.user.role)) {
        try {
            await logAction("authorization.denied", req.user._id, req.ip, {
                requiredRoles: roles
            });
        } catch (error) {
            console.error("Error recording authorization denial:", error);
            return res.status(500).json({
                success: false,
                message: "An error occurred while processing the request"
            });
        }

        return res.status(403).json({
            success: false,
            message: "You are not allowed to perform this action"
        });
    }

    next();
};

module.exports = { allowedTo };
