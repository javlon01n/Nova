import { ExtendeRequest } from "../libs/types/member";
import { T } from "../libs/types/common";
import { Response } from "express";
import Errors, { HttpCode } from "../libs/Errors";
import OrderService from "../models/order.service";
import { OrderInquiry, OrderItemUpdateInput, OrderUpdateInput } from "../libs/types/order";
import { OrderStatus } from "../libs/enums/order.enum";
import { toPositiveInt } from "../libs/utils/security";

const orderService = new OrderService();

const orderController: T = {};
/** SSR */
orderController.getAllOrdersAdmin = async (req: ExtendeRequest, res: Response) => {
    try {
        console.log("getAllOrdersAdmin");
        const data = await orderService.getAllOrdersAdmin();
        res.render("orders", { orders: data });
    } catch (err) {
        console.log("Error, getAllOrdersAdmin", err);
        res.redirect("/admin/login");
    }
};

orderController.createOrder = async (req: ExtendeRequest, res: Response) => {
    try {
        console.log("createOrder");
        const result = await orderService.createOrder(req.member, req.body);

        res.status(HttpCode.CREATED).json(result);
    } catch (err) {
        console.log("Error, createOrder:", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};

orderController.getMyOrders = async (req: ExtendeRequest, res: Response) => {
    try {
        console.log("getMyOrders");
        const { page, limit, orderStatus } = req.query;
        const inquiry: OrderInquiry = {
             page: toPositiveInt(page, 1, 1000),
             limit: toPositiveInt(limit, 10, 100),
             orderStatus: String(orderStatus) as OrderStatus,
        };
        console.log("inquiry",inquiry);
        const result = await orderService.getMyOrders(req.member, inquiry)

        res.status(HttpCode.CREATED).json(result);
    } catch (err) {
        console.log("Error, getMyOrders:", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};


orderController.updateOrder = async (req: ExtendeRequest, res: Response) => {
    try {
        console.log("updateOrder");
        const input: OrderUpdateInput = req.body;
        const result = await orderService.updateOrder(req.member, input);

        res.status(HttpCode.CREATED).json(result);
    } catch (err) {
        console.log("Error, updateOrder:", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};

orderController.updateOrderItem = async (req: ExtendeRequest, res: Response) => {
    try {
        console.log("updateOrderItem");
        const input: OrderItemUpdateInput = req.body;
        const result = await orderService.updateOrderItem(req.member, input);

        res.status(HttpCode.CREATED).json(result);
    } catch (err) {
        console.log("Error, updateOrderItem:", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};

orderController.deleteOrderItem = async (req: ExtendeRequest, res: Response) => {
    try {
        console.log("deleteOrderItem");
        const { orderItemId } = req.body;
        const result = await orderService.deleteOrderItem(req.member, orderItemId);

        res.status(HttpCode.CREATED).json(result);
    } catch (err) {
        console.log("Error, deleteOrderItem:", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};

export default orderController;