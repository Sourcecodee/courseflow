import type { Types } from "mongoose";
import "express-session";

declare global {
    namespace Express {
        interface Request {
            requestId?: string;
            user?: {
                _id: Types.ObjectId;
                uuid: string;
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
