import type { RequestHandler } from "express";

const User = require("../models/User");

const authenticateUser: RequestHandler = async (req, res, next) => {
    const userId = req.session.userId;

    if (!userId) {
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        });
    }

    try {
        const user = await User.findById(userId).select("-password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        req.user = user;
        next();
    } catch (error) {
        console.error("Error authenticating user:", error);
        res.status(500).json({
            success: false,
            message: "An error occurred while authenticating the user"
        });
    }
};

module.exports = { authenticateUser };