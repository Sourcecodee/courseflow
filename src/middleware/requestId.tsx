import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";

const requestId: RequestHandler = (req, res, next) => {
    const startedAt = Date.now();
    req.requestId = randomUUID();
    res.setHeader("X-Request-Id", req.requestId);

    res.on("finish", () => {
        console.info(JSON.stringify({
            requestId: req.requestId,
            method: req.method,
            path: req.path,
            statusCode: res.statusCode,
            durationMs: Date.now() - startedAt
        }));
    });

    next();
};

module.exports = { requestId };
