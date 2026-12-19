import express from 'express';
const routerAdmin = express.Router();
import restaurantController from './controllers/restaurant.controller';
import productController from './controllers/product.controller';
import orderController from './controllers/order.controller';
import messageController from './controllers/message.controller';
import makeUploader  from './libs/utils/uploader';
import { makeRateLimiter } from './libs/utils/security';

const adminLoginLimiter = makeRateLimiter(15 * 60 * 1000, 10);

/** Restaurant */
routerAdmin.get("/", restaurantController.goHome);
routerAdmin
   .get("/Login", restaurantController.getLogin)
   .post("/Login", adminLoginLimiter, restaurantController.processLogin);
routerAdmin
.get("/signup", restaurantController.getSignup)
.post("/signup",
   adminLoginLimiter,
   makeUploader("members").single("memberImage"),
   restaurantController.processSignup);

routerAdmin.get("/logout", restaurantController.logout);
routerAdmin.get("/check-me", restaurantController.checkAuthSession);


/** Product */
routerAdmin.get("/product/all", 
   restaurantController.verifyRestaurant,
   productController.getAllProducts
);
routerAdmin.post("/product/create",
   restaurantController.verifyRestaurant,
   makeUploader("products").array("productImages", 5),
    productController.createNewProduct);

routerAdmin.post("/product/:id", 
   restaurantController.verifyRestaurant,
   productController.updateChosenProduct);

/** Order */
routerAdmin.get("/order/all",
   restaurantController.verifyRestaurant,
   orderController.getAllOrdersAdmin
);

/** User */
routerAdmin.get("/user/all", 
   restaurantController.verifyRestaurant, 
   restaurantController.getUsers);

routerAdmin.post("/message/:id/read",
   restaurantController.verifyRestaurant,
   messageController.markMessageReadAdmin
);

routerAdmin.post("/user/edit",
   restaurantController.verifyRestaurant, 
   restaurantController.updateChosenUser)


export default routerAdmin;