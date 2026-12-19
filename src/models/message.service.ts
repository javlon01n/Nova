import MessageModel from "../schema/message.model";
import { ContactMessage, ContactMessageInput } from "../libs/types/message";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { shapeIntoMongooseObjectId } from "../libs/config";

class MessageService {
    private readonly messageModel;

    constructor() {
        this.messageModel = MessageModel;
    }

    public async createMessage(input: ContactMessageInput): Promise<ContactMessage> {
        try {
            return await this.messageModel.create(input) as unknown as ContactMessage;
        } catch (err) {
            console.error("Error, model:createMessage:", err);
            throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
        }
    }

    public async getAllMessagesAdmin(): Promise<ContactMessage[]> {
        const result = await this.messageModel
            .find()
            .sort({ createdAt: -1 })
            .lean()
            .exec();
        if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

        return result as unknown as ContactMessage[];
    }

    public async markMessageRead(id: string): Promise<ContactMessage> {
        const messageId = shapeIntoMongooseObjectId(id);
        const result = await this.messageModel
            .findByIdAndUpdate(messageId, { isRead: true }, { new: true })
            .exec();
        if (!result) throw new Errors(HttpCode.NOT_MODIFIED, Message.UPDATE_FAILED);

        return result as unknown as ContactMessage;
    }
}

export default MessageService;
