import { ProductCategory, ProductCollection, ProductSize, ProductStatus } from "../enums/product.enum";

export interface ProductVariant {
    size: ProductSize;
    color: string;
    colorHex: string;
    stock: number;
}

export interface Product {
    _id: string;
    productStatus: ProductStatus;
    productCollection: ProductCollection;
    productCategory: ProductCategory;
    productName: string;
    productPrice: number;
    productOriginalPrice?: number;
    productVariants: ProductVariant[];
    productLeftCount: number;
    productDesc?: string;
    productImages: string[];
    productViews?: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface ProductInquiry {
    order: string,
    page: number,
    limit: number,
    productCollection?: ProductCollection,
    productCategory?: ProductCategory,
    search?: string,
    onSale?: boolean
}

export interface ProductInput {
    productStatus?: ProductStatus;
    productCollection: ProductCollection;
    productCategory: ProductCategory;
    productName: string;
    productPrice: number;
    productOriginalPrice?: number;
    productVariants: ProductVariant[];
    productDesc?: string;
    productImages: string[];
}

export interface ProductUpdateInput {
    productStatus?: ProductStatus;
    productCollection?: ProductCollection;
    productCategory?: ProductCategory;
    productName?: string;
    productPrice?: number;
    productOriginalPrice?: number;
    productVariants?: ProductVariant[];
    productDesc?: string;
    productImages?: string[];
}
