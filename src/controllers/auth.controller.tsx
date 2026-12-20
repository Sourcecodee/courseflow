import type { RequestHandler } from "express";
import { formatDateForAppTimeZone } from "../utils/dateFormatting";

const User = require("../models/User");
const bcrypt = require("bcrypt");
const crypto = require("node:crypto");
import { logAction } from "../utils/auditLogger";

interface CreateUserBody {
    fName: string;
    email: string;
    age?: number;
    password: string;
    role?: string;
}

const publicUser = (user: any) => ({
    _id: user._id,
    uuid: user.uuid,
    fName: user.fName,
    email: user.email,
    age: user.age,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
});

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
            await logAction("login.failed", user?._id ?? null, req.ip, {
                reason: "invalid_credentials"
            });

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
        await logAction("login.succeeded", user._id, req.ip, {
            method: "password"
        });

        res.status(200).json({
            success: true,
            message: "User logged in successfully",
            user: publicUser(user)
        });
    } catch (error) {
        console.error("Error logging in user:", error);
        res.status(500).json({
            success: false,
            message: "An error occurred while logging in the user"
        });
    }
};

const getMe: RequestHandler = async (req, res) => {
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
        user: publicUser(user)
    });
};

const logoutUser: RequestHandler = async (req, res) => {
    try {
        const userId = req.user?._id;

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
        await logAction("logout.succeeded", userId ?? null, req.ip);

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

const getUser: RequestHandler = async (req, res) => {
    const user = req.user;

    if (!user) {
        return res.status(401).json({
            success: false,
            message: "User authentication is required"
        });
    }

    try {
        await logAction("user.read", user._id, req.ip);
    } catch (error) {
        console.error("Error recording user read audit log:", error);
        return res.status(500).json({
            success: false,
            message: "An error occurred while retrieving the user"
        });
    }

    res.status(200).json({
        success: true,
        message: "User retrieved successfully",
        user: {
            _id: user._id,
            uuid: user.uuid,
            fName: user.fName,
            email: user.email,
            age: user.age
        }
    });
};

const getAllUsers: RequestHandler = async (req, res) => {
    try {
        const users = await User.find();
        await logAction("users.listed", req.user?._id ?? null, req.ip, {
            count: users.length
        });

        res.status(200).json({
            success: true,
            message: "Users retrieved successfully",
            users: users.map((user: any) => ({
                _id: user._id,
                uuid: user.uuid,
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
    const { fName, email, age, password, role } = (req.body ?? {}) as Partial<CreateUserBody>;

    // Only self-service roles are allowed. Admin accounts are provisioned separately.
    const requestedRole = role === "instructor" ? "instructor" : "student";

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
            password: await bcrypt.hash(password, 10),
            role: requestedRole
        });

        await user.save();
        await logAction("user.created", user._id, req.ip);

        res.status(201).json({
            success: true,
            message: "User created successfully",
            user: {
                _id: user._id,
                uuid: user.uuid,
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

        await logAction("user.updated", user._id, req.ip, {
            fields: Object.keys(updateData).filter((field) => field !== "password"),
            passwordChanged: Object.hasOwn(updateData, "password")
        });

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
                uuid: updatedUser.uuid,
                fName: updatedFName,
                email: updatedEmail,
                age: updatedAge,
                role,
                createdAt: formatDateForAppTimeZone(createdAt),
                updatedAt: formatDateForAppTimeZone(updatedAt)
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

const forgotPassword: RequestHandler = async (req, res) => {
    const { email } = (req.body ?? {}) as Partial<CreateUserBody>;

    if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
            success: false,
            message: "Email is required"
        });
    }

    try {
        const user = await User.findOne({ email: email.trim().toLowerCase() });

        if (!user) {
            // Don't reveal whether an account exists, but still return success.
            return res.status(200).json({
                success: true,
                message: "If an account exists for that email, a reset link has been sent"
            });
        }

        const rawToken = crypto.randomBytes(32).toString("hex");
        user.resetPasswordToken = crypto.createHash("sha256").update(rawToken).digest("hex");
        user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
        await user.save();

        await logAction("password.reset_requested", user._id, req.ip);

        res.status(200).json({
            success: true,
            message: "If an account exists for that email, a reset link has been sent",
            // No mail provider is configured in this demo, so the token is returned in development.
            ...(process.env.NODE_ENV !== "production" ? { devToken: rawToken } : {})
        });
    } catch (error) {
        console.error("Error requesting password reset:", error);
        res.status(500).json({
            success: false,
            message: "An error occurred while requesting a password reset"
        });
    }
};

const resetPassword: RequestHandler = async (req, res) => {
    const { token, password } = (req.body ?? {}) as { token?: string; password?: string };

    if (typeof token !== "string" || !token.trim() || typeof password !== "string") {
        return res.status(400).json({
            success: false,
            message: "Token and password are required"
        });
    }

    const passwordError = getPasswordValidationError(password);
    if (passwordError) {
        return res.status(400).json({ success: false, message: passwordError });
    }

    try {
        const hashedToken = crypto.createHash("sha256").update(token.trim()).digest("hex");
        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: new Date() }
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "This reset link is invalid or has expired"
            });
        }

        user.password = await bcrypt.hash(password, 10);
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;
        await user.save();

        await logAction("password.reset_completed", user._id, req.ip);

        res.status(200).json({
            success: true,
            message: "Your password has been reset successfully"
        });
    } catch (error) {
        console.error("Error resetting password:", error);
        res.status(500).json({
            success: false,
            message: "An error occurred while resetting the password"
        });
    }
};

export { createUser, getUser, getAllUsers, loginUser, logoutUser, updateUser, getMe, forgotPassword, resetPassword };