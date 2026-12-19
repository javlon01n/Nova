import cors from "cors";
import express from "express";
import path from "path";
import router from "./router";
import routerAdmin from "./router-admin"; 
import morgan from "morgan"
import cookieParser from "cookie-parser";
import { MORGAN_FORMAT, getAllowedOrigins, isProduction } from "./libs/config";
import { securityHeaders, sanitizeRequest } from "./libs/utils/security";
import Errors from "./libs/Errors";


import session from "express-session";
import ConnectMongoDB from "connect-mongodb-session";
import { T } from "./libs/types/common";


//TSP2
const MongoDBStore = ConnectMongoDB(session);
const store = new MongoDBStore({
    uri: String(process.env.MONGO_URL),
    collection: "session",
});


//Expressni 4ta bo'lomi mavjud
/**  1-ENTRANCE **/
const app = express();
app.disable("x-powered-by"); // server Express ekanini oshkor qilmaymiz
// nginx / hosting proksi ortida: haqiqiy IP (rate limit uchun) va secure cookie ishlashi uchun
if (isProduction() || process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 1));
app.use(securityHeaders);
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static("./uploads", { dotfiles: "deny", index: false }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(express.json({ limit: "1mb" }));
app.use(
 cors({
    credentials: true,
    // origin: true har qanday saytga cookie bilan so'rov yuborishga ruxsat berardi,
    // endi faqat bizning frontend manzillarimizga ruxsat
    origin: function (origin, callback) {
        if (!origin || getAllowedOrigins().includes(origin)) callback(null, true);
        else callback(null, false);
    },
 })
);
app.use(cookieParser());
app.use(sanitizeRequest); // NoSQL injection ($ne, $gt ...) dan himoya
app.use(morgan(MORGAN_FORMAT));

// cache-busts /css and /js asset links on every server (re)start, so
// admin-panel edits show up without needing a hard browser refresh
app.locals.assetVersion = Date.now();

/** 2-SESSIONS  **/
app.use(
    session({
        secret: String(process.env.SESSION_SECRET),
        name: "nova.sid",
        cookie: {
            maxAge: 1000 * 3600 * 6, //6h
            httpOnly: true, // JS orqali o'g'irlab bo'lmaydi
            sameSite: "lax", // boshqa saytdan POST (CSRF) qilinganda cookie yuborilmaydi
            secure: isProduction(),
        },
        store: store,
        resave: false,
        saveUninitialized: false,
    })
);
app.use(function(req, res, next) {
    const sessionInstance = req.session as T;
    res.locals.member = sessionInstance.member;
    next();
});

/** 3-VIEWS **/
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

/** 4-ROUTERS **/
app.use("/admin", routerAdmin) // SSR: EJS
app.use("/", router)  //  SPA: REACT, Middleware Design pattern

/** 5-ERROR HANDLER **/
// multer (katta fayl) va boshqa kutilmagan xatolarda stack trace ni foydalanuvchiga ko'rsatmaymiz
app.use(function (err: any, req: express.Request, res: express.Response, next: express.NextFunction) {
    console.log("Error, app:", err?.message ?? err);
    if (res.headersSent) return next(err);
    if (err instanceof Errors) return res.status(err.code).json(err);
    if (err?.name === "MulterError") return res.status(400).json({ code: 400, message: err.message });
    if (err?.type === "entity.too.large") return res.status(413).json({ code: 413, message: "Payload too large!" });
    res.status(Errors.standard.code).json(Errors.standard);
});

export default app;