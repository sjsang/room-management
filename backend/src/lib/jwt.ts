import "dotenv/config";
import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET ?? "";
if (SECRET.length < 32)
    throw new Error("JWT_SECRET thiếu hoặc quá ngắn (>= 32 ký tự)");

const DAYS = 7;
export const COOKIE_NAME = "token";

export const cookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    maxAge: DAYS * 24 * 60 * 60 * 1000,
    path: "/"
};

export function signToken(userId: number): string {
    return jwt.sign(
        { sub: String(userId) },
        SECRET,
        { expiresIn: DAYS * 24 * 60 * 60 }
    )
}

export function verifyToken(token: string): number | null {
    try {
        const payload = jwt.verify(token, SECRET) as jwt.JwtPayload;
        const id = Number(payload.sub);
        return Number.isInteger(id) ? id : null;
    } catch (error) {
        return null;
    }
}