import { z } from "zod";

export function normalizePhone(input: string): string | null {
    let p = input.replace(/[\s.\-()]/g, "");
    if (p.startsWith("+84"))
        p = "0" + p.slice(3);
    else if (p.startsWith("84") && p.length === 11)
        p = "0" + p.slice(2);
    return /^0[35789]\d{8}$/.test(p) ? p : null;
}

export const phoneSchema = z.string().transform((v, ctx) => {
    const p = normalizePhone(v);
    if (!p) {
        ctx.addIssue({
            code: "custom",
            message: "Số điện thoại không hợp lệ"
        });
        return z.NEVER;
    }
    return p;
});