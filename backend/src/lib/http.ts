import type { Response } from "express";
import { z } from "zod";

const idSchema = z.coerce.number().int().positive().max(2147483647);

export function parseId(v: unknown): number | null {
    const r = idSchema.safeParse(v);
    return r.success ? r.data : null;
}

export const emptyToNull = (v: unknown) =>
    typeof v === "string" && v.trim() === "" ? null : v;

export function sendInvalid(res: Response, error: z.ZodError) {
    res.status(400).json({
        error: "Dữ liệu không hợp lệ",
        fields: error.issues.map((i) => i.path.join("."))
    });
}

export function pgCode(e: unknown): string {
    return typeof e === "object" && e !== null && "code" in e
        ? String((e as { code: unknown }).code)
        : "";
}

export class HttpError extends Error {
    status: number;
    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

export const dateStr = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày không hợp lệ")
    .refine((s) => {
        const d = new Date(`${s}T00:00:00Z`);
        return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
    }, "Ngày không hợp lệ");