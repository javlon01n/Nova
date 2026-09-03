import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import ProductService from "./models/product.service";
import { ProductCollection, ProductSize, ProductStatus } from "./libs/enums/product.enum";

async function main() {
  await mongoose.connect(process.env.MONGO_URL as string, {});
  const productService = new ProductService();

  await productService.createNewProduct({
    productStatus: ProductStatus.PROCESS,
    productCollection: ProductCollection.MAN,
    productName: "Classic Oxford Shirt",
    productPrice: 39,
    productOriginalPrice: 59,
    productDesc: "Crisp cotton oxford, tailored fit.",
    productImages: ["uploads/products/preview.png"],
    productVariants: [
      { size: ProductSize.M, color: "Black", colorHex: "#1a1a1a", stock: 12 },
      { size: ProductSize.L, color: "Navy", colorHex: "#1d4ed8", stock: 4 },
    ],
  } as any);

  await productService.createNewProduct({
    productStatus: ProductStatus.PAUSE,
    productCollection: ProductCollection.WOMAN,
    productName: "Floral Wrap Dress",
    productPrice: 54,
    productDesc: "Lightweight wrap dress for warm days.",
    productImages: ["uploads/products/preview2.png"],
    productVariants: [
      { size: ProductSize.S, color: "Beige", colorHex: "#d8c7a1", stock: 0 },
      { size: ProductSize.M, color: "Red", colorHex: "#e11d48", stock: 3 },
    ],
  } as any);

  console.log("seeded");
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
