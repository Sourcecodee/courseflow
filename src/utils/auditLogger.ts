import type { Types } from 'mongoose';
const AuditLog = require("../models/AuditLog");

type AuditDetails = Record<string, unknown>;

const logAction = async (
    action: string,
    userId: Types.ObjectId | null,
    originIp?: string,
    details: AuditDetails = {}
): Promise<void> => {
    await AuditLog.create({ action, userId, originIp, details });
};

export { logAction };