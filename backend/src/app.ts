import "dotenv/config";
import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { pool } from "./db";
import authRouter from "./routes/auth";
import propertyRouter from "./routes/property";
import roomsRouter from "./routes/rooms";
import { HttpError } from "./lib/http";
import tenantsRouter from "./routes/tenants";
import leasesRouter, { roomLeasesRouter } from "./routes/leases";

export const app = express();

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
app.use("/api/property", propertyRouter);
app.use("/api/rooms", roomsRouter);
app.use("/api/rooms/:roomId/leases", roomLeasesRouter);
app.use("/api/rooms", roomsRouter);
app.use("/api/tenants", tenantsRouter);
app.use("/api/leases", leasesRouter);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
        res.status(err.status).json({ error: err.message });
        return;
    }
    console.error(err);
    res.status(500).json({ error: "Lỗi hệ thống" });
});