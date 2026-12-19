import { Response } from "express";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { pickStringFields } from "../libs/utils/security";
import { T } from "../libs/types/common";
import { ContactMessageInput } from "../libs/types/message";
import { ExtendeRequest } from "../libs/types/member";
import MessageService from "../models/message.service";

const messageService = new MessageService();

const messageController: T = {};

/** SPA */
messageController.createMessage = async (req: ExtendeRequest, res: Response) => {
    try {
        console.log("createMessage");
        // isRead, memberId kabi maydonlarni foydalanuvchi o'zi yubora olmaydi
        const input = pickStringFields(
            req.body,
            ["messageName", "messageEmail", "messageText"],
            2000
        ) as ContactMessageInput;
        if (!input.messageName || !input.messageText || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.messageEmail ?? ""))
            throw new Errors(HttpCode.BAD_REQUEST, Message.WRONG_INPUT);
        input.messageName = input.messageName.slice(0, 100);
        input.messageEmail = input.messageEmail.slice(0, 200);
        if (req.member?._id) input.memberId = req.member._id;

        const result = await messageService.createMessage(input);
        res.status(HttpCode.CREATED).json(result);
    } catch (err) {
        console.log("Error, createMessage", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};

/** SSR (admin) */
messageController.markMessageReadAdmin = async (req: ExtendeRequest, res: Response) => {
    try {
        console.log("markMessageReadAdmin");
        const { id } = req.params;
        const result = await messageService.markMessageRead(id);
        res.status(HttpCode.OK).json({ data: result });
    } catch (err) {
        console.log("Error, markMessageReadAdmin", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};

export default messageController;
