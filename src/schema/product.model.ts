import mongoose, { Schema } from "mongoose";
import { ProductCategory, ProductCollection, ProductSize, ProductStatus } from "../libs/enums/product.enum";

const productVariantSchema = new Schema(
    {
        size: {
            type: String,
            enum: ProductSize,
            required: true,
        },

        color: {
            type: String,
            required: true,
        },

        colorHex: {
            type: String,
            required: true,
        },

        stock: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
        },
    },
    { _id: false }
);

const productSchema = new Schema(
    {
        productStatus: {
            type: String,
            enum: ProductStatus,
            default: ProductStatus.PAUSE,
        },

        productCollection: {
            type: String,
            enum: ProductCollection,
            required: true,
        },

        productCategory: {
            type: String,
            enum: ProductCategory,
            required: true,
            default: ProductCategory.CLOTHING,
        },

        productName: {
            type: String,
            required: true,
        },

        productPrice: {
            type: Number,
            required: true,
        },

        productOriginalPrice: {
            type: Number,
        },

        productVariants: {
            type: [productVariantSchema],
            required: true,
            validate: {
                validator: (variants: unknown[]) => Array.isArray(variants) && variants.length > 0,
                message: "Product requires at least one size/color variant",
            },
        },

        productLeftCount: {
            type: Number,
            required: true,
            default: 0,
        },

        productDesc: {
            type: String,
        },

        productImages: {
            type: [String],
            required: true,
        },

        productViews: {
            type: Number,
            default: 0,
        },
    },
    { timestamps: true } //updatedAt, createdAt
);

productSchema.index({ productName: 1 }, { unique: true });

export default mongoose.model("Product", productSchema);
