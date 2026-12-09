import { Router } from "express";
import { z } from "zod";
import { pool } from "../db";
import { requireAuth } from "../middleware/auth";
import { getDefaultProperty } from "../lib/ownership";
import { emptyToNull, sendInvalid } from "../lib/http";

const router = Router();
router.use(requireAuth);

const opt = (schema: z.ZodString) =>
    z.preprocess(emptyToNull, schema.nullable().optional());

const bodySchema = z
    .object({
        name: z.string().trim().min(1).max(100),
        address: opt(z.string().trim().max(200)),
        bankBin: opt(z.string().trim().regex(/^\d{6}$/)),
        bankAccount: opt(z.string().trim().regex(/^\d{6,19}$/)),
        bankAccountName: opt(z.string().trim().max(100))
    })
    .refine((d) => !!d.bankBin === !!d.bankAccount, {
        message: "Cần nhập cả ngân hàng và số tài khoản",
        path: ["bankAccount"],
    });

type PropertyRow = {
    id: number;
    name: string;
    address: string | null;
    bank_bin: string | null;
    bank_account: string | null;
    bank_account_name: string | null;
};

const toProperty = (p: PropertyRow) => ({
    id: p.id,
    name: p.name,
    address: p.address,
    bankBin: p.bank_bin,
    bankAccount: p.bank_account,
    bankAccountName: p.bank_account_name
});

router.get("/", async (req, res) => {
    const p = await getDefaultProperty(req.user!.id);
    if (!p) {
        res.status(404).json({ error: "Chưa có nhà trọ" });
        return;
    }
    res.json({ property: toProperty(p) });
});

router.put("/", async (req, res) => {
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success)
        return sendInvalid(res, parsed.error);
    const d = parsed.data;

    const current = await getDefaultProperty(req.user!.id);
    if (!current) {
        res.status(404).json({ error: "Chưa có nhà trọ" });
        return;
    }

    const { rows } = await pool.query(
        `UPDATE properties
        SET name = $1, address = $2, bank_bin = $3, bank_account = $4, bank_account_name = $5
        WHERE id = $6 AND owner_id = $7
        RETURNING id, name, address, bank_bin, bank_account, bank_account_name`,
        [
            d.name,
            d.address ?? null,
            d.bankBin ?? null,
            d.bankAccount ?? null,
            d.bankAccountName ?? null,
            current.id,
            req.user!.id
        ]
    );
    res.json({ property: toProperty(rows[0]) });
});

export default router;