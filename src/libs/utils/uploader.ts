import fs from "fs";
import path from "path";
import multer from "multer";
import { v4 } from "uuid";

/** MULTER IMAGE UPLOADER **/
// faqat rasm fayllari qabul qilinadi; kengaytma mimetype dan olinadi,
// shunda .html / .svg / .js kabi fayllar yuklanib XSS qilinmaydi
const ALLOWED_IMAGE_TYPES: { [mime: string]: string } = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
};
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

function getTargetImageStorage(address: any) {
         return multer.diskStorage ({
         destination: function (req, file, cb) {
         const target = `./uploads/${address}`;
         fs.mkdirSync(target, { recursive: true });
         cb (null, target);
    },
    filename: function (req, file, cb) {
         const extension = ALLOWED_IMAGE_TYPES[file.mimetype];
         const random_name = v4() + extension;
         cb (null, random_name);
        },
    });
}

const makeUploader =  (address: string) => {
    const storage = getTargetImageStorage(address);
    return multer({
        storage: storage,
        limits: { fileSize: MAX_IMAGE_SIZE, files: 5 },
        fileFilter: function (req, file, cb) {
            const originalExt = path.parse(file.originalname).ext.toLowerCase();
            const isImage =
                Boolean(ALLOWED_IMAGE_TYPES[file.mimetype]) &&
                [".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(originalExt);
            cb(null, isImage); // rasm bo'lmasa fayl jimgina tashlab yuboriladi
        },
    });
};

export default makeUploader


// const product_storage = multer.diskStorage({
//   destination: function (req, file, cb) {
//     cb (null, "./uploads/products");
//   },
//   filename: function (req, file, cb) {
//     console.log(file);
//     const extension = path.parse(file.originalname).ext;
//     const random_name = v4() + extension;
//     cb (null, random_name);
//  },
// });

// export const uploadProductImage = multer({ storage: product_storage });