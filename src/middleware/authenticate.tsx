import type { RequestHandler } from "express";

const User = require("../models/User");

const authenticateUser: RequestHandler = async (req, res, next) => {
    const email = req.body?.email as string | undefined;
    const { id } = req.params;

    try {
        if (!id && !email) {
            return res.status(400).json({
                success: false,
                message: "User ID or email is required"
            });
        }

        const user = id
            ? await User.findById(id)
            : await User.findOne({ email });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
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