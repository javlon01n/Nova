import mongoose, { Schema } from "mongoose";

const messageSchema = new Schema(
    {
        messageName: {
            type: String,
            required: true,
        },

        messageEmail: {
            type: String,
            required: true,
        },

        messageText: {
            type: String,
            required: true,
        },

        memberId: {
            type: Schema.Types.ObjectId,
            ref: "member",
        },

        isRead: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true, collection: "messages" }
);

export default mongoose.model("ContactMessage", messageSchema);
