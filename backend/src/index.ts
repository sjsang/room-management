import "dotenv/config";
import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { pool } from "./db";
import authRouter from "./routes/auth";

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: process.env.WEB_ORIGIN,
    credentials: true
}));

app.get("/api/health", async (_req, res) => {
    try {
        await pool.query("SELECT 1");
        res.json({
            ok: true,
            time: new Date().toISOString()
        })
    } catch (error) {
        console.log(error);
        res.status(500).json({
            ok: false,
            error: "Không truy vấn được database"
        })
    }
});

app.use("/api/auth", authRouter);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    res.status(500).json({ error: "Lỗi hệ thống" });
})

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => console.log(`API chạy tại http://localhost:${port}`));