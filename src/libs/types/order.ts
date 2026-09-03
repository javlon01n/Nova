import { ObjectId } from "mongoose";
import { OrderStatus } from "../enums/order.enum";
import { Product } from "./product";
import { ProductSize } from "../enums/product.enum";

export interface OrderItem {
    _id: ObjectId;
    itemQuantity: number;
    itemPrice: number;
    orderId: ObjectId;
    productId: ObjectId;
    productSize: ProductSize;
    productColor: string;
    itemStatus?: OrderStatus;
    itemCancelReason?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface Order {
    _id: ObjectId;
    orderTotal: number;
    orderDelivery: number;
    orderStatus: OrderStatus;
    memberId: ObjectId;
    createdAt: Date;
    updatedAt: Date;
    /** from aggregations */
    offrderItem: OrderItem;
    productData: Product[];
}

export interface OrderItemInput {
    itemQuantity: number;
    itemPrice: number;
    productId: ObjectId;
    productSize: ProductSize;
    productColor: string;
    orderId?: ObjectId;
}

export interface OrderInquiry{
    page: number;
    limit: number;
    orderStatus: OrderStatus;
}

export interface OrderUpdateInput {
    orderId: string;
    orderStatus: OrderStatus;
}

export interface OrderItemUpdateInput {
    orderItemId: string;
    itemCancelReason: string;
}