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
    const amount = input.reduce((accumulator: number, item: OrderItemInput) => {
        return accumulator + item.itemPrice * item.itemQuantity;
    }, 0);
    const delivery = amount < 100 ? 5 : 0;

    try {
        await this.reserveStock(input);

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

private async reserveStock(input: OrderItemInput[]): Promise<void> {
    for (const item of input) {
        await this.productService.decrementVariantStock(
            item.productId,
            item.productSize,
            item.productColor,
            item.itemQuantity
        );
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


   public async updateOrder(
    member: Member,
    input: OrderUpdateInput
): Promise<Order> {
    const memberId = shapeIntoMongooseObjectId(member._id),
        orderId = shapeIntoMongooseObjectId(input.orderId),
        orderStatus = input.orderStatus;

    const result = await this.orderModel
        .findOneAndUpdate(
            {
                memberId: memberId,
                _id: orderId,
            },
            { orderStatus: orderStatus },
            { new: true }
        )
        .exec();

    if (!result) throw new Errors(HttpCode.NOT_MODIFIED, Message.UPDATE_FAILED);

    if (orderStatus === OrderStatus.PROCESS) {
        await this.memberService.addUserPoint(member, 1);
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
        .findOne({ _id: item.orderId, memberId: memberId })
        .exec();
    if (!order) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    const result = await this.orderItemModel
        .findByIdAndUpdate(
            orderItemId,
            {
                itemStatus: OrderStatus.CANCEL,
                itemCancelReason: input.itemCancelReason,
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