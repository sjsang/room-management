import type { NextFunction, Request, Response } from "express";
import { pool } from "../db";
import { COOKIE_NAME, verifyToken } from "../lib/jwt";

export type AuthUser = {
    id: number;
    phone: string;
    fullName: string | null;
};

declare global {
    namespace Express {
        interface Request {
            user?: AuthUser;
        }
    }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
    const token = req.cookies?.[COOKIE_NAME];
    const userId = token ? verifyToken(token) : null;
    if (!userId) {
        res.status(401).json({ error: "Chưa đăng nhập" });
        return;
    }

    const { rows } = await pool.query(
        "SELECT id, phone, full_name, is_active FROM users WHERE id = $1",
        [userId]
    );
    const u = rows[0];
    if (!u || !u.is_active) {
        res.status(401).json({ error: "Phiên đăng nhập không hợp lệ" });
        return;
    }

    req.user = {
        id: u.id,
        phone: u.phone,
        fullName: u.full_name
    };
    next();
}