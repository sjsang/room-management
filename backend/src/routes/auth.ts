import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { pool } from "../db";
import { phoneSchema } from "../lib/phone";
import { COOKIE_NAME, cookieOptions, signToken } from "../lib/jwt";
import { requireAuth } from "../middleware/auth";

const router = Router();

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    legacyHeaders: false,
    message: { error: "Đăng nhập sai quá nhiều lần, vui lòng thử lại sau 15 phút" }
});

const loginSchema = z.object({
    phone: phoneSchema,
    password: z.string().min(1).max(72)
});

// Hash giả để vẫn tốn thời gian so sánh khi SĐT không tồn tại (chống dò SĐT qua thời gian phản hồi)
const DUMMY_HASH = bcrypt.hashSync("dummy-password", 10);

router.post("/login", loginLimiter, async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: "Dữ liệu không hợp lệ" });
        return;
    }
    const { phone, password } = parsed.data;

    const { rows } = await pool.query(
        "SELECT id, phone, full_name, password_hash, is_active FROM users WHERE phone = $1",
        [phone]
    );
    const u = rows[0];
    const ok = await bcrypt.compare(password, u?.password_hash ?? DUMMY_HASH);

    if (!u || !ok) {
        res.status(401).json({ error: "Số điện thoại hoặc mật khẩu không đúng" });
        return;
    }
    if (!u.is_active) {
        res.status(403).json({ error: "Tài khoản đã bị khóa" });
        return;
    }

    res.cookie(COOKIE_NAME, signToken(u.id), cookieOptions);
    res.json({
        user: {
            id: u.id,
            phone: u.phone,
            fullName: u.full_name
        }
    });
});

router.post("/logout", (_req, res) => {
    res.clearCookie(COOKIE_NAME, cookieOptions);
    res.json({ ok: true });
})

router.get("/me", requireAuth, (req, res) => {
    res.json({ user: req.user });
});

export default router;