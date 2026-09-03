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
    productName: "__TEST__ Classic Oxford Shirt",
    productPrice: 39,
    productDesc: "preview",
    productImages: ["uploads/products/preview.png"],
    productVariants: [
      { size: ProductSize.M, color: "Black", colorHex: "#1a1a1a", stock: 12 },
      { size: ProductSize.L, color: "Navy", colorHex: "#1d4ed8", stock: 4 },
    ],
  } as any);

  console.log("seeded");
  await mongoose.disconnect();
}

main().catch((err) => { console.error(err); process.exit(1); });
