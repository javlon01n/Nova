import { NextFunction, Request, Response } from "express";
import Errors, { HttpCode, Message } from "../Errors";
import { T } from "../types/common";

/** SECURITY HEADERS **/
// helmet o'rniga eng kerakli headerlarni o'zimiz qo'yamiz
export const securityHeaders = (req: Request, res: Response, next: NextFunction) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Cross-Origin-Resource-Policy", "same-site");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    if (req.secure) res.setHeader("Strict-Transport-Security", "max-age=15552000; includeSubDomains");
    next();
};

/** NoSQL INJECTION SANITIZER **/
// body, query va params ichidan "$" bilan boshlanuvchi yoki "." bor kalitlarni olib tashlaydi
// masalan: { memberNick: { "$ne": null } } -> { memberNick: {} }
function cleanObject(target: any): any {
    if (!target || typeof target !== "object") return target;

    if (Array.isArray(target)) {
        target.forEach((item) => cleanObject(item));
        return target;
    }

    Object.keys(target).forEach((key) => {
        if (key.startsWith("$") || key.includes(".")) {
            delete target[key];
        } else {
            cleanObject(target[key]);
        }
    });
    return target;
}

export const sanitizeRequest = (req: Request, res: Response, next: NextFunction) => {
    cleanObject(req.body);
    cleanObject(req.query);
    cleanObject(req.params);
    next();
};

/** RATE LIMITER **/
// brute-force (parol tanlash) va spamdan himoya, tashqi kutubxonasiz
export const makeRateLimiter = (windowMs: number, max: number) => {
    const hits = new Map<string, { count: number; resetAt: number }>();

    return (req: Request, res: Response, next: NextFunction) => {
        const now = Date.now();
        const key = `${req.ip}:${req.baseUrl}${req.path}`.toLowerCase();
        const entry = hits.get(key);

        if (!entry || entry.resetAt <= now) {
            hits.set(key, { count: 1, resetAt: now + windowMs });
        } else {
            entry.count += 1;
            if (entry.count > max) {
                res.setHeader("Retry-After", Math.ceil((entry.resetAt - now) / 1000));
                const error = new Errors(HttpCode.TOO_MANY_REQUESTS, Message.TOO_MANY_REQUESTS);
                return res.status(error.code).json(error);
            }
        }

        // eski yozuvlarni vaqti-vaqti bilan tozalab turamiz (xotira to'lib ketmasligi uchun)
        if (hits.size > 10000) {
            hits.forEach((value, mapKey) => {
                if (value.resetAt <= now) hits.delete(mapKey);
            });
        }
        next();
    };
};

/** HELPERS **/
export const escapeRegex = (text: string): string => {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

export const escapeHtml = (text: string): string => {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
};

// faqat ruxsat berilgan va string bo'lgan maydonlarni olib qoladi (mass assignment himoyasi)
export const pickStringFields = (source: T, fields: string[], maxLength = 1000): T => {
    const result: T = {};
    if (!source || typeof source !== "object") return result;

    fields.forEach((field) => {
        const value = source[field];
        if (typeof value === "string") result[field] = value.trim().slice(0, maxLength);
    });
    return result;
};

export const toPositiveInt = (value: unknown, fallback: number, max: number): number => {
    const num = Number(value);
    if (!Number.isInteger(num) || num < 1) return fallback;
    return Math.min(num, max);
};
