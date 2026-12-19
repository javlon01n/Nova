import   { Request, Response } from 'express';
import Errors, { HttpCode, Message } from "../libs/Errors";
import { T } from "../libs/types/common";
import ProductService from '../models/product.service';
import { ProductInput, ProductInquiry, ProductVariant } from '../libs/types/product';
import { AdminRequest, ExtendeRequest } from '../libs/types/member';
import { ProductCategory, ProductCollection } from '../libs/enums/product.enum';
import { toPositiveInt } from '../libs/utils/security';

const productService = new ProductService();

const productController: T = {};

/** SPA */
productController.getProducts = async (req: Request, res: Response) => {
      try {
        console.log("getProducts");
        const { page, limit, order, productCollection, productCategory, search, onSale } = req.query;
        const inquiry: ProductInquiry = {
            order: String(order),
            page: toPositiveInt(page, 1, 1000),
            limit: toPositiveInt(limit, 8, 100), // limit=99999999 bilan serverni yuklab bo'lmaydi
        };
        if (Object.values(ProductCollection).includes(productCollection as ProductCollection)) {
            inquiry.productCollection = productCollection as ProductCollection
        }
        if (Object.values(ProductCategory).includes(productCategory as ProductCategory)) {
            inquiry.productCategory = productCategory as ProductCategory
        }
        if (typeof search === "string" && search) inquiry.search = search;
        if (onSale === "true") inquiry.onSale = true;

        const result = await productService.getProducts(inquiry)

       res.status(HttpCode.OK).json(result);
    } catch (err) {
        console.log("Error, getProducts", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
}


productController.getProduc = async (req: ExtendeRequest, res: Response) =>{
      try {
        console.log("getProduc");
        const { id } = req.params;
        console.log("req.member:", req.member);
        
        const memberId = req.member?._id ?? null,
        result = await productService.getProduc(memberId, id);
      
        res.status(HttpCode.OK).json(result);
    } catch (err) {
        console.log("Error, getProduc", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
}


/** SSR */

productController.getAllProducts = async (req: Request, res: Response) => {
    try {
        console.log("getAllproducts");
        const data = await productService.getAllProducts();
        console.log(data);
        res.render("products", { products: data });
    } catch (err) {
        console.log("Error, getAllproducts", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};


productController.createNewProduct = async (
    req: AdminRequest, 
    res: Response
) => {
    try {
        console.log("createNewProduct");
        if (!req.files?.length)
            throw new Errors(HttpCode.INTERNAL_SERVER_ERROR, Message.CREATE_FAILED);

            const data: ProductInput = req.body;
            data.productVariants = parseVariants(req.body.productVariants);
            data.productImages = req.files?.map((ele) => {
                return ele.path;
            });

            await productService.createNewProduct(data);
            res.send(
                `<script> alert("Sucessful creation!"); window.location.replace('/admin/product/all') </script>`
            );

    } catch (err) {
        console.log("Error, createNewProduct", err);
        const message = 
        err instanceof Errors ? err.message : Message.SOMETHING_WENT_WRONG;
        res.send(
            `<script> alert("${message}"); window.location.replace('/admin/product/all') </script>`
        )
        
    }
};
 

productController.updateChosenProduct = async (req: Request, res: Response) => {
    try {
        console.log("updateChosenProduct");
        const id = req.params.id as string;

        const result = await productService.updateChosenProduct(id,req.body);

        res.status(HttpCode.OK).json({ data: result });
    } catch (err) {
        console.log("Error, updateChosenProduct", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
};
function parseVariants(raw: unknown): ProductVariant[] {
    if (Array.isArray(raw)) return raw as ProductVariant[];
    if (typeof raw !== "string" || !raw) return [];
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

export default productController;