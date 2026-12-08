import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { pool } from "./db";

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: process.env.WEB_ORIGIN,
    credentials: true
}));

app.get("/api/health", async (_req, res) => {
    try {
        const { rows } = await pool.query("SELECT count(*)::int AS n FROM users");
        res.json({
            ok: true,
            userCount: rows[0].n,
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

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => console.log(`API chạy tại http://localhost:${port}`));