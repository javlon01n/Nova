export const AUTH_TIMER = 24;
export const AUTH_COOKIE = "accessToken";
export const AUTH_FLAG_COOKIE = "memberAuth"; // frontend login bo'lganini bilishi uchun (token emas)

// cookie bilan so'rov yubora oladigan frontend manzillari (.env dagi CORS_ORIGINS bilan o'zgartirsa bo'ladi)
export const getAllowedOrigins = (): string[] => {
    return (process.env.CORS_ORIGINS ?? "http://localhost:3000,http://localhost:3003")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);
};

export const isProduction = () => process.env.NODE_ENV === "production";
export const MORGAN_FORMAT = `method :url :response-time  [:status] \n`;

import mongoose from "mongoose";
export const shapeIntoMongooseObjectId = (target: any) => {
    return typeof target === 'string' ? new mongoose.Types.ObjectId(target) : target;
};