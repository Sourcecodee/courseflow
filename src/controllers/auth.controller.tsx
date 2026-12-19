import type { RequestHandler } from "express";

const User = require("../models/User");
const bcrypt = require("bcrypt");

interface CreateUserBody {
    fName: string;
    email: string;
    age?: number;
    password: string;
}

const getPasswordValidationError = (password: unknown): string | undefined => {
    if (typeof password !== "string") {
        return "Password must be a string";
    }

    if (Array.from(password).length < 8) {
        return "Password must be at least 8 characters long";
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
        return "Password must not exceed 72 UTF-8 bytes";
    }

    if (!/\p{L}/u.test(password) || !/\p{N}/u.test(password)) {
        return "Password must contain at least one letter and one number";
    }
};

const loginUser: RequestHandler = async (req, res) => {
    const { email, password } = (req.body ?? {}) as Partial<CreateUserBody>;

    if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
        return res.status(400).json({
            success: false,
            message: "Email and password are required"
        });
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
        return res.status(400).json({
            success: false,
            message: "Password must not exceed 72 UTF-8 bytes"
        });
    }

    try {
        const user = await User.findOne({ email: email.trim().toLowerCase() });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        await new Promise<void>((resolve, reject) => {
            req.session.regenerate((error) => {
                if (error) {
                    reject(error);
                    return;
                }
                resolve();
            });
        });
        req.session.userId = user._id.toString();

        res.status(200).json({
            success: true,
            message: "User logged in successfully",
            user: {
                _id: user._id,
                fName: user.fName,
                email: user.email,
                age: user.age,
                role: user.role
            }
        });
    } catch (error) {
        console.error("Error logging in user:", error);
        res.status(500).json({
            success: false,
            message: "An error occurred while logging in the user"
        });
    }
};

const logoutUser: RequestHandler = async (req, res) => {
    try {
        await new Promise<void>((resolve, reject) => {
            req.session.destroy((error) => {
                if (error) {
                    reject(error);
                    return;
                }
                resolve();
            });
        });

        res.clearCookie("courseflow.sid", { path: "/" });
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
    const { fName, email, age, password } = (req.body ?? {}) as Partial<CreateUserBody>;

    try {
        if (
            typeof fName !== "string" ||
            !fName.trim() ||
            typeof email !== "string" ||
            !email.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "First name and email are required"
            });
        }

        const passwordError = getPasswordValidationError(password);
        if (passwordError) {
            return res.status(400).json({
                success: false,
                message: passwordError
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await User.findOne({ email: normalizedEmail });

        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: "User with this email already exists"
            });
        }

        const user = new User({
            fName: fName.trim(),
            email: normalizedEmail,
            age,
            password: await bcrypt.hash(password, 10)
        });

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

    try {
        const { fName, email, age, password } = (req.body ?? {}) as Partial<CreateUserBody>;
        const updateData: Partial<CreateUserBody> = {};

        if (fName !== undefined) {
            if (typeof fName !== "string" || !fName.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "First name must be a non-empty string"
                });
            }
            updateData.fName = fName.trim();
        }

        if (email !== undefined) {
            if (typeof email !== "string" || !email.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Email must be a non-empty string"
                });
            }
            updateData.email = email.trim().toLowerCase();
        }

        if (age !== undefined) {
            if (typeof age !== "number" || !Number.isFinite(age)) {
                return res.status(400).json({
                    success: false,
                    message: "Age must be a number"
                });
            }
            updateData.age = age;
        }

        if (password !== undefined) {
            const passwordError = getPasswordValidationError(password);
            if (passwordError) {
                return res.status(400).json({
                    success: false,
                    message: passwordError
                });
            }
            updateData.password = await bcrypt.hash(password, 10);
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one valid user field is required"
            });
        }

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

        const {
            _id,
            fName: updatedFName,
            email: updatedEmail,
            age: updatedAge,
            role,
            createdAt,
            updatedAt
        } = updatedUser;

        res.status(200).json({
            success: true,
            message: "User updated successfully",
            user: {
                _id,
                fName: updatedFName,
                email: updatedEmail,
                age: updatedAge,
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