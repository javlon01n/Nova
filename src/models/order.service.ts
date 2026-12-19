import OrderItemModel from "../schema/orderitem.model";
import OrderModel from "../schema/order.model";
import { Member } from "../libs/types/member";
import { Order, OrderInquiry, OrderItem, OrderItemInput, OrderItemUpdateInput, OrderUpdateInput } from "../libs/types/order";
import { shapeIntoMongooseObjectId } from "../libs/config";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { ObjectId } from "mongoose";
import MemberService from './member.service';
import ProductService from './product.service';
import { OrderStatus } from "../libs/enums/order.enum";
import { ProductSize } from "../libs/enums/product.enum";
import mongoose from "mongoose";

const MAX_ORDER_ITEMS = 50;
const MAX_ITEM_QUANTITY = 100;
const MAX_OPEN_ORDERS = 10; // to'lanmagan (PAUSE) orderlar soni: stockni band qilib qo'yishdan himoya

// user o'zi qaysi statusga o'tkaza oladi: { yangi status: [qaysi statusdan] }
// (masalan FINISH bo'lgan orderni qayta PROCESS qilib ball yig'ib bo'lmaydi)
const USER_ORDER_TRANSITIONS: { [status: string]: OrderStatus[] } = {
    [OrderStatus.PROCESS]: [OrderStatus.PAUSE],
    [OrderStatus.FINISH]: [OrderStatus.PAUSE, OrderStatus.PROCESS],
    [OrderStatus.DELETE]: [OrderStatus.PAUSE],
};

class OrderService {
    private readonly orderModel;
    private readonly orderItemModel;
    private readonly memberService;
    private readonly productService;

    constructor() {
        this.orderModel = OrderModel;
        this.orderItemModel = OrderItemModel;
        this.memberService = new MemberService();
        this.productService = new ProductService();
    }

    public async createOrder(
    member: Member,
    input: OrderItemInput[]
): Promise<Order> {
    const memberId = shapeIntoMongooseObjectId(member._id);
    input = this.validateOrderItems(input);

    const openOrders = await this.orderModel
        .countDocuments({ memberId: memberId, orderStatus: OrderStatus.PAUSE })
        .exec();
    if (openOrders >= MAX_OPEN_ORDERS)
        throw new Errors(HttpCode.TOO_MANY_REQUESTS, Message.TOO_MANY_OPEN_ORDERS);

    try {
        // narx frontenddan emas, bazadagi productdan olinadi
        // (oldin itemPrice: 0 yuborib tekinga sotib olish mumkin edi)
        await this.reserveStock(input);

        const amount = input.reduce((accumulator: number, item: OrderItemInput) => {
            return accumulator + item.itemPrice * item.itemQuantity;
        }, 0);
        const delivery = amount < 100 ? 5 : 0;

        const newOrder: Order = await this.orderModel.create({
            orderTotal: amount + delivery,
            orderDelivery: delivery,
            memberId: memberId,
        });

        const orderId = newOrder._id;
        console.log("orderId:", orderId);
        await this.recordOrderItem(orderId, input);

        return newOrder;
    } catch (err) {
        console.log("Error, model:createOrder:", err);
        if (err instanceof Errors) throw err;
        throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
    }
}

private validateOrderItems(input: OrderItemInput[]): OrderItemInput[] {
    if (!Array.isArray(input) || input.length === 0 || input.length > MAX_ORDER_ITEMS)
        throw new Errors(HttpCode.BAD_REQUEST, Message.WRONG_INPUT);

    return input.map((item: OrderItemInput) => {
        const quantity = Number(item?.itemQuantity);
        if (
            !item ||
            !mongoose.isValidObjectId(item.productId) ||
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > MAX_ITEM_QUANTITY ||
            !Object.values(ProductSize).includes(item.productSize) ||
            typeof item.productColor !== "string" ||
            !item.productColor
        )
            throw new Errors(HttpCode.BAD_REQUEST, Message.WRONG_INPUT);

        // faqat kerakli maydonlar, itemPrice keyin bazadan qo'yiladi
        return {
            productId: item.productId,
            productSize: item.productSize,
            productColor: item.productColor,
            itemQuantity: quantity,
            itemPrice: 0,
        };
    });
}

private async reserveStock(input: OrderItemInput[]): Promise<void> {
    const reserved: OrderItemInput[] = [];
    try {
        for (const item of input) {
            const product = await this.productService.decrementVariantStock(
                item.productId,
                item.productSize,
                item.productColor,
                item.itemQuantity
            );
            item.itemPrice = product.productPrice;
            reserved.push(item);
        }
    } catch (err) {
        // bitta item topilmasa, oldin kamaytirilgan stocklarni qaytarib qo'yamiz
        for (const item of reserved) {
            await this.productService.restoreVariantStock(
                item.productId,
                item.productSize,
                item.productColor,
                item.itemQuantity
            );
        }
        throw err;
    }
}

private async recordOrderItem(
    orderId: ObjectId,
    input: OrderItemInput[]
): Promise<void> {
    const promisedList = input.map(async (item: OrderItemInput) => {
        item.orderId = orderId;
        item.productId = shapeIntoMongooseObjectId(item.productId);
        await this.orderItemModel.create(item);
        return "INSERTED";
    });

    const orderItemsState = await Promise.all(promisedList);
    console.log("orderItemsState:", orderItemsState);
  }

  public async getMyOrders(
    member: Member,
    inquiry: OrderInquiry
): Promise<Order[]> {
    const memberId = shapeIntoMongooseObjectId(member._id);
    if (!Object.values(OrderStatus).includes(inquiry.orderStatus))
        throw new Errors(HttpCode.BAD_REQUEST, Message.WRONG_INPUT);
    const matches = { memberId: memberId, orderStatus: inquiry.orderStatus };

    const result = await this.orderModel
        .aggregate([
            { $match: matches },
            { $sort: { updatedAt: -1 } },
            { $skip: (inquiry.page - 1) * inquiry.limit },
            { $limit: inquiry.limit },
            {
                $lookup: {
                    from: "orderItems",
                    localField: "_id",
                    foreignField: "orderId",
                    as: "orderItems",
                },
            },
            {
                $lookup: {
                    from: "products",
                    localField: "orderItems.productId",
                    foreignField: "_id",
                    as: "productData"
                }
            }
        ])
        .exec();
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    return result;
   }


   public async getAllOrdersAdmin(): Promise<Order[]> {
    const result = await this.orderModel
        .aggregate([
            { $match: { orderStatus: { $ne: OrderStatus.DELETE } } },
            { $sort: { updatedAt: -1 } },
            {
                $lookup: {
                    from: "orderItems",
                    localField: "_id",
                    foreignField: "orderId",
                    as: "orderItems",
                },
            },
            {
                $lookup: {
                    from: "products",
                    localField: "orderItems.productId",
                    foreignField: "_id",
                    as: "productData",
                },
            },
            {
                $lookup: {
                    from: "members",
                    localField: "memberId",
                    foreignField: "_id",
                    as: "memberData",
                },
            },
            { $project: { "memberData.memberPassword": 0 } },
        ])
        .exec();
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    return result;
   }

   public async updateOrder(
    member: Member,
    input: OrderUpdateInput
): Promise<Order> {
    const memberId = shapeIntoMongooseObjectId(member._id),
        orderId = shapeIntoMongooseObjectId(input.orderId),
        orderStatus = input.orderStatus;

    const allowedFrom = USER_ORDER_TRANSITIONS[orderStatus];
    if (!allowedFrom) throw new Errors(HttpCode.BAD_REQUEST, Message.NOT_ALLOWED);

    const result = await this.orderModel
        .findOneAndUpdate(
            {
                memberId: memberId,
                _id: orderId,
                orderStatus: { $in: allowedFrom },
            },
            { orderStatus: orderStatus },
            { new: true }
        )
        .exec();

    if (!result) throw new Errors(HttpCode.NOT_MODIFIED, Message.UPDATE_FAILED);

    if (orderStatus === OrderStatus.PROCESS) {
        await this.memberService.addUserPoint(member, 1);
    }
    // bekor qilingan (DELETE) orderdagi mahsulotlar stockga qaytadi
    if (orderStatus === OrderStatus.DELETE) {
        const items = await this.orderItemModel
            .find({ orderId: orderId, itemStatus: { $ne: OrderStatus.CANCEL } })
            .exec();
        for (const it of items) {
            await this.productService.restoreVariantStock(it.productId, it.productSize, it.productColor, it.itemQuantity);
        }
    }
    return result;
}

   public async updateOrderItem(
    member: Member,
    input: OrderItemUpdateInput
): Promise<OrderItem> {
    const memberId = shapeIntoMongooseObjectId(member._id),
        orderItemId = shapeIntoMongooseObjectId(input.orderItemId);

    const item = await this.orderItemModel.findById(orderItemId).exec();
    if (!item) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    const order = await this.orderModel
        .findOne({ _id: item.orderId, memberId: memberId, orderStatus: { $ne: OrderStatus.DELETE } })
        .exec();
    if (!order) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    const result = await this.orderItemModel
        .findByIdAndUpdate(
            orderItemId,
            {
                itemStatus: OrderStatus.CANCEL,
                itemCancelReason:
                    typeof input.itemCancelReason === "string" ? input.itemCancelReason.slice(0, 500) : "",
            },
            { new: true }
        )
        .exec();

    if (!result) throw new Errors(HttpCode.NOT_MODIFIED, Message.UPDATE_FAILED);
    return result;
}

   public async deleteOrderItem(
    member: Member,
    orderItemId: string
): Promise<OrderItem> {
    const memberId = shapeIntoMongooseObjectId(member._id),
        itemId = shapeIntoMongooseObjectId(orderItemId);

    const item = await this.orderItemModel.findById(itemId).exec();
    if (!item) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    const order = await this.orderModel
        .findOne({ _id: item.orderId, memberId: memberId, orderStatus: OrderStatus.PAUSE })
        .exec();
    if (!order) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    const result = await this.orderItemModel.findByIdAndDelete(itemId).exec();
    if (!result) throw new Errors(HttpCode.NOT_MODIFIED, Message.UPDATE_FAILED);
    if (result.itemStatus !== OrderStatus.CANCEL) {
        await this.productService.restoreVariantStock(result.productId, result.productSize, result.productColor, result.itemQuantity);
    }

    const remaining = await this.orderItemModel.find({ orderId: order._id }).exec();
    if (remaining.length === 0) {
        await this.orderModel
            .findByIdAndUpdate(order._id, { orderStatus: OrderStatus.DELETE })
            .exec();
    } else {
        const itemsPrice = remaining.reduce(
            (accumulator: number, it) => accumulator + it.itemPrice * it.itemQuantity,
            0,
        );
        const delivery = itemsPrice < 100 ? 5 : 0;
        await this.orderModel
            .findByIdAndUpdate(order._id, {
                orderTotal: itemsPrice + delivery,
                orderDelivery: delivery,
            })
            .exec();
    }

    return result;
}
}

export default OrderService;