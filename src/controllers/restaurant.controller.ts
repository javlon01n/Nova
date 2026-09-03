import   { NextFunction, Request, Response } from 'express';
import { T } from "../libs/types/common";
import MemberService from '../models/member.service';
import ProductService from '../models/product.service';
import {AdminRequest, LoginInput, MemberInput } from '../libs/types/member';
import { MemberType } from '../libs/enums/member.enum';
import Errors, { HttpCode, Message } from '../libs/Errors';



const memberService = new MemberService();
const productService = new ProductService();

const restaurantController: T = {};

restaurantController.goHome = async (req: Request, res: Response) => {
    try {
        console.log("goHome")
        let productCount = 0;
        let inStockCount = 0;
        let memberCount = 0;
        try {
            const [products, members] = await Promise.all([
                productService.getAllProducts(),
                memberService.getUsers(),
            ]);
            productCount = products.length;
            inStockCount = products.filter((p) => p.productLeftCount > 0).length;
            memberCount = members.length;
        } catch (statsErr) {
            console.log("Error, goHome stats", statsErr);
        }
        res.render("home", { productCount, inStockCount, memberCount });
        // responsni turlari: send | json | redirect | end | render
    } catch (err) {
        console.log("Error, goHome", err);
        res.redirect("/admin");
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
        res.render("Login");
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
     
        const newMember: MemberInput = req.body;
        newMember.memberImage = file?.path;
        newMember.memberType = MemberType.RESTAURANT
        const result = await memberService.processSignup(newMember);


        req.session.member = result;
        req.session.save(function () {
            res.redirect("/admin/product/all");  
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

        console.log("body:", req.body);
        const input: LoginInput = req.body;
        const result = await memberService.processLogin(input);
        

         req.session.member = result;
        req.session.save(function () {
            res.redirect("/admin/product/all");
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
        console.log("result:", result);

        res.render("users", { users: result });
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
            res.send(`<script> alert(" ${req.session.member.memberNick}") </script>`);
        else res.send(`<script> alert(" ${Message.NOT_AUTHENTICATED}") </script>`);
     } catch (err) {
        console.log("Error, processLogin", err);
        res.send(err);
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