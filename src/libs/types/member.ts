import { ObjectId } from "mongoose";
import { MemberStatus, MemberType } from "../enums/member.enum";
import { Request } from "express";
import { Session } from 'express-session';
import { ObjectID } from '../../../node_modules/connect-mongodb-session/node_modules/mongodb/src/index';

export interface Member {
    _id: ObjectId;
memberType: MemberType;
memberStatus: MemberStatus;
memberNick: string;
memberPhone: string;
memberPassword?: string;
memberEmail?: string;
memberAddress?: string;
memberDesc?: string;
memberImage?: string;
memberPoints: number;
createdAt: Date;
updatedAt: Date;
}


export interface MemberInput {
memberType?: MemberType;
memberStatus?: MemberStatus;
memberNick: string;
memberPhone: string;
memberPassword: string;
memberEmail?: string;
memberAddress?: string;
memberDesc?: string;
memberImage?: string;
memberPoints?: number;
}

export interface LoginInput {
    memberNick: string;
    memberPassword: string;
}

export interface GoogleLoginInput {
    credential: string; // Google Identity Services bergan ID token
}

export interface GoogleProfile {
    email: string;
    name?: string;
    picture?: string;
    googleId: string;
}


export interface MemberUpdateInput {
    _id: ObjectId
memberStatus?: MemberStatus; 
memberNick?: string; 
memberPhone?: string; 
memberPassword?: string; 
memberAddress?: string; 
memberDesc?: string; 
memberImage?: string; 
}


export interface ExtendeRequest extends Request {
    member: Member;
    file: Express.Multer.File;
    files: Express.Multer.File[];
}

    export interface AdminRequest extends Request {
    member: Member;
    session:Session & { member: Member };
    file: Express.Multer.File;
    files: Express.Multer.File[];
}