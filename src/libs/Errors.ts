export enum HttpCode {
    OK = 200,
    CREATED = 201,
    NOT_MODIFIED = 304,
    BAD_REQUEST = 400,
    UNAUTHORIZED = 401,
    FORBIDDEN = 403,
    NOT_FOUND = 404,
    TOO_MANY_REQUESTS = 429,
    INTERNAL_SERVER_ERROR = 500,
}

export enum Message {
    SOMETHING_WENT_WRONG = "Something went wrong!",
    NO_DATA_FOUND = "No data is found!",
    CREATE_FAILED = "Create is failed!",
    UPDATE_FAILED = "Update is failed",

    USED_NICK_PHONE = "You are inserting already used nick or phone!",
    TOKEN_CRETION_FILED = "Token creation error!",
    NO_MEMBER_NICK = "Wrong nick or password, please try again!",
    BLOCKED_USER = "You have been blocked, contact restaurant!",
    WRONG_PASSWORD = "Wrong nick or password, please try again!",
    WEAK_PASSWORD = "Password must be at least 6 characters!",
    TOO_MANY_OPEN_ORDERS = "You have too many unpaid orders, please finish or delete them first!",
    NOT_AUTHENTICATED = "You are not authenticated, please login first!",
    GOOGLE_AUTH_FAILED = "Google authentication failed, please try again!",
    WRONG_INPUT = "Please provide valid inputs!",
    TOO_MANY_REQUESTS = "Too many requests, please try again later!",
    NOT_ALLOWED = "This action is not allowed!",

    NO_VARIANTS = "Product requires at least one size/color variant!",
    DUPLICATE_VARIANT = "The same size and color is added twice, merge them into one row!",
    OUT_OF_STOCK = "Selected size/color is out of stock!",
}

class Errors extends Error {
    public code: HttpCode;
    public message: Message;

    static standard = {
        code: HttpCode.INTERNAL_SERVER_ERROR,
        message: Message.SOMETHING_WENT_WRONG,
    }

    constructor(statusCode: HttpCode, statusMessage: Message) {
        super();
        this.code = statusCode;
        this.message = statusMessage;
    }
}

export default Errors;