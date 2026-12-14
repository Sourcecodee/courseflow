import type { RequestHandler } from "express";

const User = require("../models/User");

interface CreateUserBody {
    fName: string;
    email: string;
    age: number;
}

const createUser: RequestHandler = async (req, res) => {
    const { fName, email, age } = req.body as CreateUserBody;

    try {
        if (!fName || !email) {
            return res.status(400).json({
                success: false,
                message: "First name and email are required"
            });
        }
        const user = new User({ fName, email, age });
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: "User with this email already exists"
            });
        }

        await user.save();

        res.status(201).json({
            success: true,
            message: "User created successfully",
            user: {
                id: user._id,
                fName: user.fName,
                email: user.email,
                age: user.age
            }
        });
    } catch (error) {
        console.error("Error creating user:", error);
        res.status(500).json({
            success: false,
            message: "An error occurred while creating the user"
        });
    }
};

module.exports = createUser;