import { shapeIntoMongooseObjectId } from "../libs/config";
import { ProductSize, ProductStatus } from "../libs/enums/product.enum";
import Errors, { HttpCode, Message } from "../libs/Errors";
import {
     Product,
     ProductInput,
     ProductInquiry,
     ProductUpdateInput,
     ProductVariant }
     from "../libs/types/product";
import productModel from "../schema/product.model";
import { T } from "../libs/types/common";
import mongoose, { ObjectId } from "mongoose"
import ViewService from './View.service';
import { ViewInput } from "../libs/types/view";
import { ViewGroup } from "../libs/enums/view.enum";
import { escapeRegex } from "../libs/utils/security";

// faqat shu maydonlar bo'yicha sort qilish mumkin
const SORTABLE_FIELDS = ["createdAt", "updatedAt", "productPrice", "productViews", "productName"];


class ProductService {
    [x: string]: any;
    private readonly productModel;
    public viewService;

    constructor() {
           this.productModel = productModel;
           this.viewService = new ViewService();
        }

/** SPA */

public async getProducts( inquiry: ProductInquiry): Promise<Product[]> {
    const match: T = { productStatus: ProductStatus.PROCESS };

    if (inquiry.productCollection)
        match.productCollection = inquiry.productCollection;
    if (inquiry.productCategory)
        match.productCategory = inquiry.productCategory;
    if (inquiry.search) {
        // regex belgilarini escape qilamiz: ReDoS va regex injection dan himoya
        match.productName = { $regex: new RegExp(escapeRegex(inquiry.search.slice(0, 100)), "i") };
    }
    if (inquiry.onSale) {
        match.productOriginalPrice = { $exists: true, $nin: [null, ""] };
    }

    const order = SORTABLE_FIELDS.includes(inquiry.order) ? inquiry.order : "createdAt";
    const sort: T =
    order === "productPrice"
    ? { [ order]: 1 }
    : { [ order]: -1 };

    const result = await this.productModel
    .aggregate([
        { $match: match },
        { $sort: sort },
        { $skip: (inquiry.page * 1 - 1) * inquiry.limit },
        { $limit: inquiry.limit * 1 },
    ])
    .exec();
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    return result.map(withLiveStockCount);
}


public async getProduc(
    memberId: ObjectId | null,
    id: string
): Promise<Product> {
    if (!mongoose.isValidObjectId(id)) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);
    const productId = shapeIntoMongooseObjectId(id);

    let result = await this.productModel
    .findOne({
        _id: productId,
    productStatus: ProductStatus.PROCESS,
    })
    .lean()
    .exec();
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    if (memberId) {
    // Check Existence
    const input: ViewInput = {
        memberId: memberId,
        viewRefId: productId,
        viewGroup: ViewGroup.PRODUCT, 
    };
    const existView = await this.viewService.checkViewExistence(input);

    console.log("exist", existView);
    
    // Insert View
    if (!existView) {
        await this.viewService.insertMemberView(input);

        // Increase Counts
        result = await this.productModel
        .findByIdAndUpdate(
            productId,
            { $inc: { productViews: +1 } },
            { new: true }
        )
        .lean()
        .exec();
    }
}

    return withLiveStockCount(result as unknown as Product);

}

/** SSR */

public async getAllProducts(): Promise<Product[]> {
    const result = await this.productModel.find().lean().exec();
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    return (result as unknown as Product[]).map(withLiveStockCount);
}



public async createNewProduct(input: ProductInput): Promise<Product> {
    try {
        if (!input.productVariants?.length)
            throw new Errors(HttpCode.BAD_REQUEST, Message.NO_VARIANTS);
        input.productVariants = normalizeVariants(input.productVariants);
        assertNoDuplicateVariants(input.productVariants);

        (input as ProductInput & { productLeftCount: number }).productLeftCount =
            sumVariantStock(input.productVariants);

        return await this.productModel.create(input) as unknown as Product;
    }   catch (err) {
            console.error("Error, model:createNewProduct:", err);
            if (err instanceof Errors) throw err;
            throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
        }
    }


public async updateChosenProduct(
    id: string,
    input: ProductUpdateInput
): Promise<Product> {
    // stringni object idga o'tkazamiz
    id = shapeIntoMongooseObjectId(id);
    if (input.productVariants !== undefined) {
        input.productVariants = normalizeVariants(input.productVariants);
        assertNoDuplicateVariants(input.productVariants);
    }
    if (input.productVariants)
        (input as ProductUpdateInput & { productLeftCount: number }).productLeftCount =
            sumVariantStock(input.productVariants);

    const result = await this.productModel
    .findOneAndUpdate({ _id: id }, input, {new: true})
    .exec();
    if (!result) throw new Errors(HttpCode.NOT_MODIFIED, Message.UPDATE_FAILED);

    return result as unknown as Product;
}

public async decrementVariantStock(
    productId: ObjectId | string,
    size: ProductSize,
    color: string,
    quantity: number
): Promise<Product> {
    const id = shapeIntoMongooseObjectId(productId);
    const result = await this.productModel
        .findOneAndUpdate(
            {
                _id: id,
                productStatus: ProductStatus.PROCESS, // sotuvda bo'lmagan productni order qilib bo'lmaydi
                productVariants: { $elemMatch: { size, color, stock: { $gte: quantity } } },
            },
            {
                $inc: {
                    "productVariants.$.stock": -quantity,
                    productLeftCount: -quantity,
                },
            },
            { new: true }
        )
        .exec();
    if (!result) throw new Errors(HttpCode.BAD_REQUEST, Message.OUT_OF_STOCK);

    return result as unknown as Product;
}

public async restoreVariantStock(
    productId: ObjectId | string,
    size: ProductSize,
    color: string,
    quantity: number
): Promise<void> {
    const id = shapeIntoMongooseObjectId(productId);
    await this.productModel
        .updateOne(
            { _id: id, productVariants: { $elemMatch: { size, color } } },
            {
                $inc: {
                    "productVariants.$.stock": quantity,
                    productLeftCount: quantity,
                },
            }
        )
        .exec();
}
}

// variantlarni tekshirib, faqat kerakli maydonlarni qoldiradi (admin paneldan keladi)
const HEX_RE = /^#[0-9a-f]{6}$/i;
function normalizeVariants(raw: unknown): ProductVariant[] {
    if (!Array.isArray(raw) || raw.length === 0 || raw.length > 200)
        throw new Errors(HttpCode.BAD_REQUEST, Message.NO_VARIANTS);
    return raw.map((v: any) => {
        const stock = Number(v?.stock);
        const color = typeof v?.color === "string" ? v.color.trim() : "";
        if (
            !Object.values(ProductSize).includes(v?.size) ||
            !color || color.length > 40 ||
            typeof v?.colorHex !== "string" || !HEX_RE.test(v.colorHex) ||
            !Number.isInteger(stock) || stock < 0 || stock > 100000
        )
            throw new Errors(HttpCode.BAD_REQUEST, Message.WRONG_INPUT);
        return { size: v.size, color, colorHex: v.colorHex.toLowerCase(), stock };
    });
}

// bitta mahsulotda bir xil o'lcham + rang (nom va rang kodi) faqat bir marta bo'lishi kerak:
// sotuvda stock faqat birinchi mos qatordan ayiriladi, takror qator "yolg'on" qoldiq ko'rsatadi
function assertNoDuplicateVariants(variants: ProductVariant[]): void {
    const seen = new Set<string>();
    for (const variant of variants) {
        const key = `${variant.size}|${String(variant.color ?? "").trim().toLowerCase()}|${String(variant.colorHex ?? "").toLowerCase()}`;
        if (seen.has(key)) throw new Errors(HttpCode.BAD_REQUEST, Message.DUPLICATE_VARIANT);
        seen.add(key);
    }
}

function sumVariantStock(variants: ProductVariant[]): number {
    return variants.reduce((sum, variant) => sum + Number(variant.stock || 0), 0);
}

/**
 * productLeftCount is a denormalized cache kept in sync by createNewProduct /
 * updateChosenProduct / decrementVariantStock, but productVariants can also be
 * edited out-of-band (direct DB edits, future admin tooling). Every read path
 * recomputes it live from the variants so display is never stale, regardless
 * of how the stored value drifted.
 */
function withLiveStockCount(product: Product): Product {
    if (!product?.productVariants) return product;
    return { ...product, productLeftCount: sumVariantStock(product.productVariants) };
}

export default ProductService;