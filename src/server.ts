import dotenv from 'dotenv'
dotenv.config();
import mongoose from "mongoose";
import app from "./app"

// maxfiy kalitlar bo'lmasa yoki juda qisqa bo'lsa server ishga tushmaydi
// (aks holda token "undefined" degan kalit bilan imzolanib qolardi)
["SECRET_TOKEN", "SESSION_SECRET", "MONGO_URL"].forEach((key) => {
    const value = process.env[key];
    if (!value || (key !== "MONGO_URL" && value.length < 16)) {
        console.error(`ERROR: .env dagi ${key} yo'q yoki juda qisqa (kamida 16 belgi)!`);
        process.exit(1);
    }
});


mongoose.set('strictQuery', true); // ← shu qatorni qo'shing
mongoose.connect(process.env.MONGO_URL as string, {})
    .then(() => {  })


//TSP 1
mongoose
.connect(process.env.MONGO_URL as string, {})
.then((data) => {
    console.log("MongoDB connection succeed");
    const PORT = process.env.PORT ?? 3003;
    app.listen(PORT, function () {
        console.info(`The server is running successfully on port: ${PORT}`);
        console.info(`Admin project on http://localhost:${PORT}/admin`)
    });
})
.catch((err) => console.log("ERROR on connection MongoDB", err));