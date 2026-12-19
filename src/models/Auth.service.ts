import { AUTH_TIMER } from "../libs/config";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { Member } from "../libs/types/member";
import  jwt  from "jsonwebtoken";
import https from "https";
import { GoogleProfile } from "../libs/types/member";

class AuthService {
    private readonly secretToken;

    constructor() {
        this.secretToken = process.env.SECRET_TOKEN as string;    
    }
 
    public async createToken (payload: Member) {
        return new Promise ((resolve, reject) => {
            const duration = `${AUTH_TIMER}h`;
            jwt.sign(
                payload,
                this.secretToken,
                {
                  expiresIn: duration,
                  algorithm: "HS256",
                },
                (err, token) => {
                    if (err)
                        reject (
                         new Errors (HttpCode.UNAUTHORIZED, Message.TOKEN_CRETION_FILED)
                        ) ;
                    else resolve(token as string);
                }
            );
        });
    }

public async checkAuth (token: string): Promise<Member> {
    // algorithms ni aniq ko'rsatamiz: "none" va algoritm almashtirish hujumlaridan himoya
    const result: Member = (await jwt. verify(
        token, this. secretToken, { algorithms: ["HS256"] }
    )) as Member;
    console.log (`---[AUTH] memberNick: ${result.memberNick} —--`);
    return result;
    }

    /** GOOGLE ID TOKEN TEKSHIRUVI **/
    // Oldin frontend yuborgan email ga ishonib login qilinardi - istalgan odam
    // boshqaning emailini yozib uning akkauntiga kira olardi.
    // Endi Google bergan credential (ID token) Google serverida tekshiriladi.
    public async verifyGoogleCredential(credential: string): Promise<GoogleProfile> {
        const clientId = process.env.GOOGLE_CLIENT_ID;
        if (!clientId || typeof credential !== "string" || !credential)
            throw new Errors(HttpCode.UNAUTHORIZED, Message.GOOGLE_AUTH_FAILED);

        const payload: any = await new Promise((resolve, reject) => {
            const url = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`;
            const request = https.get(url, (response) => {
                let body = "";
                response.on("data", (chunk) => (body += chunk));
                response.on("end", () => {
                    try {
                        if (response.statusCode !== 200) return reject(new Error("Invalid Google token"));
                        resolve(JSON.parse(body));
                    } catch (err) {
                        reject(err);
                    }
                });
            });
            request.on("error", reject);
            request.setTimeout(5000, () => request.destroy(new Error("Google timeout")));
        }).catch((err) => {
            console.log("Error, verifyGoogleCredential", err?.message);
            throw new Errors(HttpCode.UNAUTHORIZED, Message.GOOGLE_AUTH_FAILED);
        });

        const validIssuer = ["accounts.google.com", "https://accounts.google.com"].includes(payload.iss);
        const emailVerified = payload.email_verified === true || payload.email_verified === "true";
        if (payload.aud !== clientId || !validIssuer || !emailVerified || !payload.email || !payload.sub)
            throw new Errors(HttpCode.UNAUTHORIZED, Message.GOOGLE_AUTH_FAILED);

        return {
            email: String(payload.email).toLowerCase(),
            name: payload.name,
            picture: payload.picture,
            googleId: String(payload.sub),
        };
    }

}

export default AuthService