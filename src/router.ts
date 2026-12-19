import express from 'express';
const router = express.Router();
import memberController from './controllers/member.controller';
import uploader from "./libs/utils/uploader"
import productController from './controllers/product.controller';
import orderController from './controllers/order.controller';
import messageController from './controllers/message.controller';
import { makeRateLimiter } from './libs/utils/security';

// brute-force himoyasi: 15 daqiqada 10 ta login urinish, 1 soatda 10 ta signup
const loginLimiter = makeRateLimiter(15 * 60 * 1000, 10);
const signupLimiter = makeRateLimiter(60 * 60 * 1000, 10);
const messageLimiter = makeRateLimiter(60 * 60 * 1000, 5);

/** Member */
router.get("/member/restaurant",memberController.getRestaurant);
router.post("/member/login", loginLimiter, memberController.login);
router.post("/member/signup", signupLimiter, memberController.signup);
router.post("/member/google-login", loginLimiter, memberController.googleLogin);
router.post(
    "/member/logout",
    memberController.verifyAuth, 
    memberController.logout
);
router.get(
    "/member/detail", 
    memberController.verifyAuth,
    memberController.getMemberDetail);

router.post(
    "/member/update",
    memberController.verifyAuth,
uploader("members").single("memberImage"),
memberController.updateMember
);

router.get("/member/top-users", memberController.getTopUsers);


/** Message */
router.post(
    "/message/create",
    messageLimiter,
    memberController.retrieveAuth,
    messageController.createMessage
);

/** Product */
router.get("/product/all", productController.getProducts);
router.get("/product/:id", 
    memberController.retrieveAuth, 
    productController.getProduc
);


/** Order */
router.post("/order/create",
    memberController.verifyAuth,
    orderController.createOrder
);

router.get("/order/all", 
    memberController.verifyAuth,
    orderController.getMyOrders
);

router.post("/order/update",
    memberController.verifyAuth,
    orderController.updateOrder
);

router.post("/order/item/return",
    memberController.verifyAuth,
    orderController.updateOrderItem
);

router.post("/order/item/delete",
    memberController.verifyAuth,
    orderController.deleteOrderItem
);

export default router;