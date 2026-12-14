import type { RequestHandler } from "express";

const User = require("../models/User");

interface CreateUserBody {
    fName: string;
    email: string;
    age: number;
}

const loginUser: RequestHandler = async (req, res) => {
    const user = req.user;

    if (!user) {
        return res.status(401).json({
            success: false,
            message: "User authentication is required"
        });
    }

    res.status(200).json({
        success: true,
        message: "User logged in successfully",
        user: {
            _id: user._id,
            fName: user.fName,
            email: user.email,
            age: user.age
        }
    });
};

const logoutUser: RequestHandler = async (req, res) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: "User authentication is required"
        });
    }

    try {
        res.status(200).json({
            success: true,
            message: "User logged out successfully"
        });
    } catch (error) {
        console.error("Error logging out user:", error);
        res.status(500).json({
            success: false,
            message: "An error occurred while logging out the user"
        });
    }
}

const getUser: RequestHandler = (req, res) => {
    const user = req.user;

    if (!user) {
        return res.status(401).json({
            success: false,
            message: "User authentication is required"
        });
    }

    res.status(200).json({
        success: true,
        message: "User retrieved successfully",
        user: {
            _id: user._id,
            fName: user.fName,
            email: user.email,
            age: user.age
        }
    });
};

const getAllUsers: RequestHandler = async (req, res) => {
    try {
        const users = await User.find();

        res.status(200).json({
            success: true,
            message: "Users retrieved successfully",
            users: users.map((user: any) => ({
                _id: user._id,
                fName: user.fName,
                email: user.email,
                age: user.age
            }))
        });
    } catch (error) {
        console.error("Error retrieving users:", error);
        res.status(500).json({
            success: false,
            message: "An error occurred while retrieving the users"
        });
    }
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
                _id: user._id,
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

const updateUser: RequestHandler = async (req, res) => {
    const user = req.user;

    if (!user) {
        return res.status(401).json({
            success: false,
            message: "User authentication is required"
        });
    }

   const updateData = req.body;

    try {
        const updatedUser = await User.findByIdAndUpdate(user._id, updateData, {
            new: true,
            runValidators: true
        });

        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const { _id, fName, email, age, role, createdAt, updatedAt } = updatedUser;

        res.status(200).json({
            success: true,
            message: "User updated successfully",
            user: {
                _id,
                fName,
                email,
                age,
                role,
                createdAt,
                updatedAt
            }
        });
    } catch (error) {
        console.error("Error updating user:", error);
        res.status(500).json({
            success: false,
            message: "An error occurred while updating the user"
        });
    }
}

export { createUser, getUser, getAllUsers, loginUser, logoutUser, updateUser };