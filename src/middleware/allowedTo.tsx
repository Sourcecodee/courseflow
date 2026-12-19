import type { RequestHandler } from "express";

type UserRole = "user" | "admin";

const allowedTo = (...roles: UserRole[]): RequestHandler => (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        });
    }

    if (!roles.includes(req.user.role)) {
        return res.status(403).json({
            success: false,
            message: "You are not allowed to perform this action"
        });
    }

    next();
};

module.exports = { allowedTo };
