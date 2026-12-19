import MemberModel from "../schema/Member.model"
import { GoogleProfile, LoginInput, Member, MemberInput, MemberUpdateInput } from "../libs/types/member";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { MemberStatus, MemberType } from "../libs/enums/member.enum";
import * as bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { shapeIntoMongooseObjectId } from "../libs/config";

class MemberService {
    [x: string]: any;
  
    private readonly memberModel;


    constructor() {
       this.memberModel = MemberModel;
    }


    /** SPA */

    public async getRestaurant(): Promise<Member> {
        const result = await this.memberModel
        .findOne({ memberType: MemberType.RESTAURANT })
        .exec();
        if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

        return result as unknown as Member;
    }


    public async signup(input: MemberInput): Promise<Member> {
        const salt = await bcrypt.genSalt();
        input.memberPassword = await bcrypt.hash(input.memberPassword, salt);

        try {
            // SPA orqali faqat oddiy USER ochiladi (RESTAURANT/admin emas)
            const result = await this.memberModel.create({
                ...input,
                memberType: MemberType.USER,
                memberStatus: MemberStatus.ACTIVE,
                memberPoints: 0,
            });
            result.memberPassword = "";
            return result.toJSON() as unknown as Member;
        }   catch (err) {
            console.log("Error, model:signup", err);
            throw new Errors(HttpCode.BAD_REQUEST, Message.USED_NICK_PHONE);
        }
    }

    public async login(input: LoginInput): Promise<Member> {
        const member = await this.memberModel
        .findOne(
            { memberNick: input.memberNick,
                memberStatus: { $ne: MemberStatus.DELETE },
             },
            { memberNick: 1, memberPassword: 1, memberStatus: 1}
        )
        .exec();
        if (!member) throw new Errors(HttpCode.UNAUTHORIZED, Message.WRONG_PASSWORD);
        else if (member.memberStatus === MemberStatus.BLOCK) {
            throw new Errors(HttpCode.FORBIDDEN, Message.BLOCKED_USER);
        }

        const isMatch = await bcrypt.compare(
            input.memberPassword,
            member.memberPassword

        );
        if (!isMatch) {
            throw new Errors(HttpCode.UNAUTHORIZED, Message.WRONG_PASSWORD);

        }


        return await this.memberModel.findById(member._id).lean().exec() as unknown as Member;
    }


    public async googleLogin(input: GoogleProfile): Promise<Member> {
        const existing = await this.memberModel
        .findOne({ memberEmail: input.email, memberStatus: { $ne: MemberStatus.DELETE } })
        .exec();

        if (existing) {
            // admin (RESTAURANT) akkauntiga Google orqali kirib bo'lmaydi
            if (existing.memberType !== MemberType.USER) {
                throw new Errors(HttpCode.FORBIDDEN, Message.GOOGLE_AUTH_FAILED);
            }
            if (existing.memberStatus === MemberStatus.BLOCK) {
                throw new Errors(HttpCode.FORBIDDEN, Message.BLOCKED_USER);
            }
            return existing.toJSON() as unknown as Member;
        }

        const salt = await bcrypt.genSalt();
        const randomPassword = await bcrypt.hash(uuidv4(), salt);

        const nickBase = input.email.split("@")[0].replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 30) || "user";
        let memberNick = nickBase;
        let suffix = 0;
        while (await this.memberModel.exists({ memberNick })) {
            suffix += 1;
            memberNick = `${nickBase}${suffix}`;
        }

        try {
            const result = await this.memberModel.create({
                memberNick,
                memberPhone: `google-${input.googleId}`,
                memberPassword: randomPassword,
                memberEmail: input.email,
                memberImage: input.picture,
            });
            result.memberPassword = "";
            return result.toJSON() as unknown as Member;
        } catch (err) {
            console.log("Error, model:googleLogin", err);
            throw new Errors(HttpCode.BAD_REQUEST, Message.GOOGLE_AUTH_FAILED);
        }
    }


    public async isActiveMember(member: Member): Promise<boolean> {
        if (!member?._id) return false;
        const memberId = shapeIntoMongooseObjectId(member._id);
        const result = await this.memberModel
        .exists({ _id: memberId, memberStatus: MemberStatus.ACTIVE })
        .exec();
        return Boolean(result);
    }


    public async getMemberDetail(member: Member): Promise<Member> {
        const memberId = shapeIntoMongooseObjectId(member._id);
        const result = await this.memberModel
        .findOne({ _id: memberId, memberStatus: MemberStatus.ACTIVE})
        .exec ();
        if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

        return result as unknown as Member;
    }


    public async updateMember(
        member: Member,
        input: MemberUpdateInput
    ): Promise<Member> {
        const memberId = shapeIntoMongooseObjectId(member._id);
        const result = await this.memberModel
        .findOneAndUpdate({ _id: memberId }, input, { new: true }) //idni member Idga tenglayabmiz va 2-argumentda yanglashimiz kerak bo'lgan objectni berayabmiz va 3-si obtion xisoblanadi unda yangilangan malumotni ber deyapmiz
        .exec();
        if (!result) throw new Errors(HttpCode.NOT_MODIFIED, Message.UPDATE_FAILED);

        return result as unknown as Member;
    }

    public async getTopUsers(): Promise<Member[]> {
        const result = await this.memberModel
        .find({
            memberStatus: MemberStatus.ACTIVE, //sorching condition berayapmiz 
            memberPoints: { $gte: 1 }, //bu yergacha bo'lgan natija bizga qureyni beradi
        })
        .sort({ memberPoints: -1 })
        .limit(4)
        .exec();
        if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

        return result as unknown as Member[];
    }


    public async addUserPoint (member: Member, point: number): Promise<Member> {
        const memberId = shapeIntoMongooseObjectId (member._id);
        
        return await this.memberModel
        .findOneAndUpdate(
            {
                _id: memberId, 
                memberType: MemberType.USER,
                memberStatus: MemberStatus.ACTIVE,
            },
            { $inc: { memberPoints: point } },
            {new: true }
        )
        .exec ();
    }


    /** SSR */

    public async processSignup(input: MemberInput): Promise<Member> {
        const exist = await this.memberModel
         .findOne({ memberType: MemberType.RESTAURANT})
         .exec();
        if (exist) throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);

        const salt = await bcrypt.genSalt();
        input.memberPassword = await bcrypt.hash(input.memberPassword, salt);

        try {
            const result = await this.memberModel.create(input);
            result.memberPassword = "";
            return result as unknown as Member;
        }   catch (err) {
            throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
        }
    }

    public async processLogin(input: LoginInput): Promise<Member> {
        const member = await this.memberModel
        .findOne(
            {
                memberNick: input.memberNick,
                memberType: MemberType.RESTAURANT, // admin panelga faqat RESTAURANT kiradi
                memberStatus: MemberStatus.ACTIVE,
            },  // FILTER
            { memberNick: 1, memberPassword: 1} // PROJECTION
        )
        .exec();
        if (!member) throw new Errors(HttpCode.UNAUTHORIZED, Message.WRONG_PASSWORD);

        const isMatch = await bcrypt.compare(
            input.memberPassword,
            member.memberPassword
        );


        if (!isMatch) {
            throw new Errors(HttpCode.UNAUTHORIZED, Message.WRONG_PASSWORD);
        }

        return await this.memberModel.findById(member._id).exec() as unknown as Member;
    }

    public async getUsers(): Promise<Member[]> {
        const result = await this.memberModel
        .find({ memberType: MemberType.USER})
        .exec();
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    return result as unknown as Member[];
     
    }

    public async updateChosenUser(input: MemberUpdateInput ): Promise<Member[]> {
        input._id = shapeIntoMongooseObjectId(input._id);
        // admin paneldan faqat user statusi o'zgaradi (parol, type va h.k. emas)
        if (!Object.values(MemberStatus).includes(input.memberStatus))
            throw new Errors(HttpCode.BAD_REQUEST, Message.WRONG_INPUT);

        const result = await this.memberModel
        .findOneAndUpdate({ _id: input._id, memberType: MemberType.USER }, //fiter
             { memberStatus: input.memberStatus },  //obdate
             {new: true}) //obtion
        .exec();
    if (!result) throw new Errors(HttpCode.NOT_MODIFIED, Message.UPDATE_FAILED);

    return result as unknown as Member[];
     
    }
}


export default MemberService;