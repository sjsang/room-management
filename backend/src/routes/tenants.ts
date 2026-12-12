import { Router } from "express";
import { pool } from "../db";
import { requireAuth } from "../middleware/auth";
import { getDefaultProperty } from "../lib/ownership";
import { HttpError, parseId, pgCode, sendInvalid } from "../lib/http";
import { tenantSchema } from "../lib/schemas";

const router = Router();
router.use(requireAuth);

type TenantRow = {
    id: number;
    full_name: string;
    phone: string | null;
    id_number: string | null;
    note: string | null;
    rooms?: string[]
};

const maskId = (s: string | null) =>
    s === null
        ? null
        : s.length <= 6
            ? "*".repeat(s.length)
            : s.slice(0, 3) + "*".repeat(s.length - 7) + s.slice(-4);

const toListItem = (t: TenantRow) => ({
    id: t.id,
    fullName: t.full_name,
    phone: t.phone,
    note: t.note,
    idNumberMasked: maskId(t.id_number),
    rooms: t.rooms ?? []
});

const toDetail = (t: TenantRow) => ({
    id: t.id,
    fullName: t.full_name,
    phone: t.phone,
    note: t.note,
    idNumber: t.id_number
})

const notFound = () => new HttpError(404, "Không tìm thấy người thuê");

router.get("/", async (req, res) => {
    const { rows } = await pool.query(
        `SELECT t.id, t.full_name, t.phone, t.id_number, t.note,
            COALESCE (
                array_agg(r.name ORDER BY r.name) FILTER (WHERE r.id IS NOT NULL), 
                '{}'
            ) AS rooms
        FROM tenants t
        JOIN properties p ON p.id = t.property_id
        LEFT JOIN leases l ON l.tenant_id = t.id AND l.status = 'ACTIVE'
        LEFT JOIN rooms r ON r.id = l.room_id
        WHERE p.owner_id = $1
        GROUP BY t.id
        ORDER BY t.full_name`,
        [req.user!.id]
    );
    res.json({ tenants: rows.map(toListItem) });
});

router.get("/:id", async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) throw notFound();
    const { rows } = await pool.query(
        `SELECT t.id, t.full_name, t.phone, t.id_number, t.note
        FROM tenants t
        JOIN properties p ON p.id = t.property_id
        WHERE p.owner_id = $1 AND t.id = $2`,
        [req.user!.id, id]
    );
    if (!rows[0]) throw notFound();
    res.json({ tenant: toDetail(rows[0]) });
});

router.post("/", async (req, res) => {
    const parsed = tenantSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalid(res, parsed.error);
    const d = parsed.data;

    const prop = await getDefaultProperty(req.user!.id);
    if (!prop) throw new HttpError(409, "Chưa có nhà trọ");

    const { rows } = await pool.query(
        `INSERT INTO tenants (property_id, full_name, phone, id_number, note)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, full_name, phone, id_number, note`,
        [prop.id, d.fullName, d.phone ?? null, d.idNumber ?? null, d.note ?? null]
    );
    res.status(201).json({ tenant: toDetail(rows[0]) });
});

router.put("/:id", async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) throw notFound();
    const parsed = tenantSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalid(res, parsed.error);
    const d = parsed.data;

    const { rows } = await pool.query(
        `UPDATE tenants t
        SET full_name = $1, phone = $2, id_number = $3, note = $4
        FROM properties p
        WHERE t.id = $5 AND p.id = t.property_id AND p.owner_id = $6`,
        [d.fullName, d.phone ?? null, d.idNumber ?? null, d.note ?? null, id, req.user!.id]
    );
    if (!rows[0]) throw notFound();
    res.json({ tenant: toDetail(rows[0]) });
});

router.delete("/:id", async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) throw notFound();
    try {
        const { rowCount } = await pool.query(
            `DELETE FROM tenants t USING properties p
            WHERE t.id = $1 AND p.id = t.property_id AND p.owner_id = $2`,
            [id, req.user!.id]
        );
        if (!rowCount) throw notFound();
        res.json({ ok: true })
    } catch (error) {
        if (pgCode(error) === "23503") throw new HttpError(409, "Người thuê đã có hợp đồng, không thể xóa");
        throw error;
    }
});

export default router;