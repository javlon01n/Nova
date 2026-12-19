import   { NextFunction, Request, Response } from 'express';
import { T } from "../libs/types/common";
import MemberService from '../models/member.service';
import { ExtendeRequest, GoogleLoginInput, LoginInput, Member, MemberInput, MemberUpdateInput } from '../libs/types/member';
import Errors, { HttpCode, Message } from '../libs/Errors';
import AuthService from '../models/Auth.service';
import { AUTH_COOKIE, AUTH_FLAG_COOKIE, AUTH_TIMER, isProduction } from '../libs/config';
import { pickStringFields } from '../libs/utils/security';

const memberService = new MemberService();
const authService = new AuthService();

const memberController: T = {};

// token cookie httpOnly: XSS bo'lsa ham JS uni o'qiy olmaydi.
// frontend login holatini bilishi uchun alohida "memberAuth" cookie (ichida token yo'q)
const setAuthCookies = (res: Response, token: string) => {
    const options = {
        maxAge: AUTH_TIMER * 3600 * 1000,
        sameSite: "lax" as const,
        secure: isProduction(),
    };
    res.cookie(AUTH_COOKIE, token, { ...options, httpOnly: true });
    res.cookie(AUTH_FLAG_COOKIE, "true", { ...options, httpOnly: false });
};

const clearAuthCookies = (res: Response) => {
    res.clearCookie(AUTH_COOKIE, { httpOnly: true, sameSite: "lax" });
    res.clearCookie(AUTH_FLAG_COOKIE, { sameSite: "lax" });
};

memberController.getRestaurant = async (req: Request, res: Response) => {
    try {
        console.log("getRestaurant");
        const result = await memberService.getRestaurant();
        
        res.status(HttpCode.OK).json(result);
    } catch (err) {
        console.log("Error, getRestaurant", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};


memberController.signup = async (req: Request, res: Response) => {
    try {
        console.log("signup");
        // faqat ruxsat berilgan maydonlar: memberType, memberStatus, memberPoints
        // kabi maydonlarni foydalanuvchi o'zi yubora olmaydi
        const input: MemberInput = {
            ...pickStringFields(req.body, ["memberNick", "memberPhone", "memberEmail", "memberAddress", "memberDesc"], 200),
            memberPassword: req.body?.memberPassword,
        } as MemberInput;
        if (!input.memberNick || !input.memberPhone || typeof input.memberPassword !== "string" || !input.memberPassword)
            throw new Errors(HttpCode.BAD_REQUEST, Message.WRONG_INPUT);
        if (input.memberPassword.length < 6 || input.memberPassword.length > 128)
            throw new Errors(HttpCode.BAD_REQUEST, Message.WEAK_PASSWORD);

        const result: Member = await memberService.signup(input);
        const token = await authService.createToken(result);
        setAuthCookies(res, token as string);

        res.status(HttpCode.CREATED).json({member: result});
    } catch (err) {
        console.log("Error, signup", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};

memberController.login = async (req: Request, res: Response) => {
    try {
        console.log("login");
        const { memberNick, memberPassword } = req.body ?? {};
        if (typeof memberNick !== "string" || typeof memberPassword !== "string")
            throw new Errors(HttpCode.BAD_REQUEST, Message.WRONG_INPUT);

        const input: LoginInput = { memberNick, memberPassword },
        result = await memberService.login(input),
        token = await authService.createToken(result);
        setAuthCookies(res, token as string);

        res.status(HttpCode.OK).json({member: result});
    } catch (err) {
        console.log("Error, login", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};

memberController.googleLogin = async (req: Request, res: Response) => {
    try {
        console.log("googleLogin");
        const input: GoogleLoginInput = req.body,
        profile = await authService.verifyGoogleCredential(input?.credential),
        result: Member = await memberService.googleLogin(profile),
        token = await authService.createToken(result);
        setAuthCookies(res, token as string);

        res.status(HttpCode.OK).json({member: result});
    } catch (err) {
        console.log("Error, googleLogin", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};

memberController.logout = (req: ExtendeRequest, res: Response,) => {
    try {
        console.log("logout");
        clearAuthCookies(res);
        res.status(HttpCode.OK).json({ logout: true });
    } catch (err) {
        console.log("Error, logout", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
}

memberController.getMemberDetail = async (req: ExtendeRequest, res: Response,) => {
    try {
        console.log("getMemberDetail");
        const result = await memberService.getMemberDetail(req.member);

        res.status(HttpCode.OK).json(result);
    } catch (err) {
        console.log("Error, getMemberDetail", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};

memberController.getTopUsers = async ( req: Request, res: Response) => {
        try {
        console.log("getTopUsers");
        const result = await memberService.getTopUsers();

        res.status(HttpCode.OK).json(result);
    } catch (err) {
        console.log("Error, getTopUsers", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};

memberController.verifyAuth = async (
    req: ExtendeRequest, 
    res: Response,
    next: NextFunction 
) => {
    try {
        const token = req.cookies[AUTH_COOKIE];
        if(token) req.member = await authService.checkAuth(token).catch(() => null);
        if  (!req.member)
            throw new Errors(HttpCode.UNAUTHORIZED, Message.NOT_AUTHENTICATED);

        // token hali amalda bo'lsa ham admin bloklagan/o'chirgan user kira olmasin
        const isActive = await memberService.isActiveMember(req.member);
        if (!isActive) {
            clearAuthCookies(res);
            throw new Errors(HttpCode.FORBIDDEN, Message.BLOCKED_USER);
        }

        next();
    } catch (err) {
        console.log("Error, verifyAuth", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};

memberController.updateMember = async (req: ExtendeRequest, res: Response) => {
    try {
        // faqat profil maydonlari: memberType, memberStatus, memberPoints, memberPassword o'zgartirilmaydi
        const input: MemberUpdateInput = pickStringFields(
            req.body,
            ["memberNick", "memberPhone", "memberAddress", "memberDesc"],
            200
        ) as MemberUpdateInput;
        if (!input.memberNick) delete input.memberNick;
        if (!input.memberPhone) delete input.memberPhone;
        if(req.file) input.memberImage = req.file.path.replace(/\\/g,"/"); //windowslar uchun  / ni to'g'irlab beradi
        const result = await memberService.updateMember(req.member, input);

        res.status(HttpCode.OK).json(result)
    } catch (err) {
        console.log("Error, updateMember", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
}



memberController.retrieveAuth = async (
    req: ExtendeRequest, 
    res: Response,
    next: NextFunction 
  ) => {
    try {
        const token = req.cookies[AUTH_COOKIE];
        if(token) req.member = await authService.checkAuth(token);
        next();

    } catch (err) {
        console.log("Error, retrieveAuth", err);
       next();
    }
};

export default memberController;