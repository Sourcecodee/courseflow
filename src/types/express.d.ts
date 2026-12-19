import type { Types } from "mongoose";
import "express-session";

declare global {
    namespace Express {
        interface Request {
            user?: {
                _id: Types.ObjectId;
                fName: string;
                email: string;
                age?: number;
                role: "user" | "admin";
            };
        }
    }
}

declare module "express-session" {
    interface SessionData {
        userId?: string;
    }
}

export {};
