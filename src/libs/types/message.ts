import { ObjectId } from "mongoose";

export interface ContactMessage {
    _id: ObjectId;
    messageName: string;
    messageEmail: string;
    messageText: string;
    memberId?: ObjectId;
    isRead: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface ContactMessageInput {
    messageName: string;
    messageEmail: string;
    messageText: string;
    memberId?: ObjectId;
}
