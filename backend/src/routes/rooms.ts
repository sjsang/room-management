import { Router } from "express";
import type { Response } from "express";
import { z } from "zod";
import { pool } from "../db";
import { requireAuth } from "../middleware/auth";
import { getDefaultProperty } from "../lib/ownership";
import {
    emptyToNull,
    parseId,
    pgCode,
    sendInvalid
} from "../lib/http";

const router = Router();
router.use(requireAuth);

const roomSchema = z.object({
    name: z.string().trim().min(1).max(50),
    basePrice: z.number().int().min(0).max(100_000_000),
    note: z.preprocess(emptyToNull, z.string().trim().max(500).nullable().optional()),
});

type RoomRow = {
    id: number;
    name: string;
    base_price: number;
    note: string | null;
    lease_id: number | null;
    tenant_name: string | null;
};

const toRoom = (r: RoomRow) => ({
    id: r.id,
    name: r.name,
    basePrice: r.base_price,
    note: r.note,
    status: r.lease_id ? "OCCUPIED" : "VACANT",
    leaseId: r.lease_id,
    tenantName: r.tenant_name
});

const ROOM_SELECT = `
    SELECT r.id, r.name, r.base_price, r.note, l.id AS lease_id, t.full_name AS tenant_name
    FROM rooms r
    JOIN properties p ON p.id = r.property_id
    LEFT JOIN leases l ON l.room_id = r.id AND l.status = 'ACTIVE'
    LEFT JOIN tenants t ON t.id = l.tenant_id
    WHERE p.owner_id = $1`;

async function findRoom(ownerId: number, roomId: number) {
    const { rows } = await pool.query(`${ROOM_SELECT} AND r.id = $2`, [ownerId, roomId]);
    return rows[0] ? toRoom(rows[0]) : null;
}

const notFound = (res: Response) =>
    res.status(404).json({ error: "Không tìm thấy phòng" });

const statusSchema = z.enum(["all", "vacant", "occupied"]).catch("all");

router.get("/", async (req, res) => {
    const status = statusSchema.parse(req.query.status);
    const extra = status === "vacant"
        ? " AND l.id IS NULL"
        : status === "occupied"
            ? " AND l.id IS NOT NULL"
            : "";
    const { rows } = await pool.query(ROOM_SELECT + extra, [req.user!.id]);
    const rooms = rows
        .map(toRoom)
        .sort((a, b) => a.name.localeCompare(b.name, "vi", { numeric: true }));
    res.json({ rooms });
})

router.get("/:id", async (req, res) => {
    const id = parseId(req.params.id);
    const room = id ? await findRoom(req.user!.id, id) : null;
    if (!room) return notFound(res);
    res.json({ room });
});

router.post("/", async (req, res) => {
    const parsed = roomSchema.safeParse(req.body);
    if (!parsed.success)
        return sendInvalid(res, parsed.error);
    const d = parsed.data;

    const prop = await getDefaultProperty(req.user!.id);
    if (!prop) {
        res.status(409).json({ error: "Chưa có nhà trọ" });
        return;
    }

    try {
        const { rows } = await pool.query(
            `
            INSERT INTO rooms (property_id, name, base_price, note)
            VALUES ($1, $2, $3, $4)
            RETURNING id`,
            [prop.id, d.name, d.basePrice, d.note ?? null]
        );
        res.status(201).json({ room: await findRoom(req.user!.id, rows[0].id) });
    } catch (error) {
        if (pgCode(error) == "23505") {
            res.status(409).json({ error: "Tên phòng đã tồn tại" });
            return;
        }
        throw error;
    }
});

router.put("/:id", async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return notFound(res);
    const parsed = roomSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalid(res, parsed.error);
    const d = parsed.data;

    try {
        const { rowCount } = await pool.query(
            `UPDATE rooms r
            SET name = $1, base_price = $2, note = $3
            FROM properties p
            WHERE r.id = $4 AND p.id = r.property_id AND p.owner_id = $5`,
            [d.name, d.basePrice, d.note ?? null, id, req.user?.id]
        );
        if (!rowCount) return notFound(res);
        res.json({ room: await findRoom(req.user!.id, id) });
    } catch (error) {
        if (pgCode(error) === "23505") {
            res.status(409).json({ error: "Tên phòng đã tồn tại" });
            return;
        }
        throw error;
    }
})

router.delete("/:id", async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return notFound(res);

    try {
        const { rowCount } = await pool.query(
            `DELETE FROM rooms r USING properties p
            WHERE r.id = $1 AND p.id = r.property_id AND p.owner_id = $2`,
            [id, req.user!.id]
        );
        if (!rowCount) return notFound(res);
        res.json({ ok: true })
    } catch (error) {
        if (pgCode(error) === "23503") {
            res.status(409).json({ error: "Phòng đã có lịch sử (hợp đồng, chỉ số), không thể xóa" });
            return;
        }
        throw error;
    }
});

export default router;