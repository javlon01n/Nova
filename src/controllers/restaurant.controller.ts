import   { NextFunction, Request, Response } from 'express';
import { T } from "../libs/types/common";
import MemberService from '../models/member.service';
import MessageService from '../models/message.service';
import {AdminRequest, LoginInput, MemberInput } from '../libs/types/member';
import { MemberType } from '../libs/enums/member.enum';
import Errors, { HttpCode, Message } from '../libs/Errors';
import { escapeHtml, pickStringFields } from '../libs/utils/security';



const memberService = new MemberService();
const messageService = new MessageService();

const restaurantController: T = {};

restaurantController.goHome = (req: AdminRequest, res: Response) => {
    try {
        console.log("goHome")
        if (req.session?.member) res.redirect("/admin/product/all");
        else res.redirect("/admin/login");
    } catch (err) {
        console.log("Error, goHome", err);
        res.redirect("/admin/login");
    }
};

restaurantController.getSignup = (req: Request, res: Response) => {
    try {
        console.log("getSignup");
        res.render("signup");
    } catch (err) {
        console.log("Error, getSignup", err);
        res.redirect("/admin");
    }
};

restaurantController.getLogin = (req: Request, res: Response) => {
    try {
        console.log("getLogin");
        res.render("login");
    } catch (err) {
        console.log("Error, getLogin", err);
        res.redirect("/admin");
    }
};

restaurantController.processSignup = async (
    req: AdminRequest, 
    res: Response) => {
    try {
        const file = req.file;
        if (!file)
            throw new Errors(HttpCode.BAD_REQUEST, Message.SOMETHING_WENT_WRONG);
     
        const newMember: MemberInput = {
            ...pickStringFields(req.body, ["memberNick", "memberPhone", "memberEmail", "memberAddress", "memberDesc"], 200),
            memberPassword: req.body?.memberPassword,
        } as MemberInput;
        if (!newMember.memberNick || !newMember.memberPhone || typeof newMember.memberPassword !== "string" || !newMember.memberPassword)
            throw new Errors(HttpCode.BAD_REQUEST, Message.WRONG_INPUT);
        if (newMember.memberPassword.length < 6 || newMember.memberPassword.length > 128)
            throw new Errors(HttpCode.BAD_REQUEST, Message.WEAK_PASSWORD);
        newMember.memberImage = file?.path;
        newMember.memberType = MemberType.RESTAURANT
        const result = await memberService.processSignup(newMember);

        // session fixation dan himoya: login bo'lganda yangi session id
        req.session.regenerate(function () {
            req.session.member = result;
            req.session.save(function () {
                res.redirect("/admin/product/all");
            });
        });

        
    } catch (err) {
        console.log("Error, processSignup", err);
        const message = 
        err instanceof Errors ? err.message : Message.SOMETHING_WENT_WRONG;
        res.send(`<script> alert(" ${message}"); window.location.replace('/admin/signup') </script>`

        ); 
    }
};

restaurantController.processLogin = async (
    req: AdminRequest, 
    res: Response
) => {
    try {
        console.log("processLogin");

        const { memberNick, memberPassword } = req.body ?? {};
        if (typeof memberNick !== "string" || typeof memberPassword !== "string")
            throw new Errors(HttpCode.BAD_REQUEST, Message.WRONG_INPUT);

        const input: LoginInput = { memberNick, memberPassword };
        const result = await memberService.processLogin(input);

        // session fixation dan himoya: login bo'lganda yangi session id
        req.session.regenerate(function () {
            req.session.member = result;
            req.session.save(function () {
                res.redirect("/admin/product/all");
            });
        });

       
    } catch (err) {
        console.log("Error, processLogin", err);
        const message = 
        err instanceof Errors ? err.message : Message.SOMETHING_WENT_WRONG;
        res.send(`<script> alert(" ${message}"); window.location.replace('/admin/login') </script>`);
    }
};

restaurantController.logout = async (req: AdminRequest, res: Response) => {
    try {
        console.log("logout");
        req.session.destroy(function () {
            res.redirect("/admin");
        });
    } catch (err) {
        console.log("Error,logout", err);
        res.redirect("/admin");
    }
};


restaurantController.getUsers = async (req: Request, res: Response) => {
    try {
        console.log("getUsers");
        const result = await memberService.getUsers();
        const messages = await messageService.getAllMessagesAdmin();

        res.render("users", { users: result, messages: messages });
    } catch (err) {
        console.log("Error, getUsers", err);
        res.redirect("/admin/login");
    }
};

restaurantController.updateChosenUser = async (req: Request, res: Response) => {
    try {
        console.log("updateChosenUser");
        const result = await memberService.updateChosenUser(req.body);
         
        res.status(HttpCode.OK).json({ data: result }); 
    } catch (err) {
        console.log("Error, updateChosenUser", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};

restaurantController.checkAuthSession = async (
    req: AdminRequest, 
    res: Response
) => {    
     try {
        console.log("Error, checkAuthSession");
        if (req.session?.member) 
            res.send(`<script> alert(" ${escapeHtml(req.session.member.memberNick)}") </script>`);
        else res.send(`<script> alert(" ${Message.NOT_AUTHENTICATED}") </script>`);
     } catch (err) {
        console.log("Error, checkAuthSession", err);
        res.status(Errors.standard.code).json(Errors.standard);
    }
};


restaurantController.verifyRestaurant = (
    req: AdminRequest, 
    res: Response,
    next: NextFunction
) => {
    if (req.session?.member?.memberType === MemberType.RESTAURANT) {
        req.member = req.session.member;
        next();
    } else {
        const message = Message.NOT_AUTHENTICATED;
        res.send(
            `<script> alert("${message}"); window.location.replace('/admin/login'); </script>`
        );
    }
};

export default restaurantController;