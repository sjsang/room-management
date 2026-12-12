import { Router, type Request } from "express";
import type { PoolClient } from "pg";
import { check, httpUrl, z } from "zod";
import { pool, withTx } from "../db";
import { requireAuth } from "../middleware/auth";
import { HttpError, dateStr, parseId, pgCode, sendInvalid } from "../lib/http";
import { tenantSchema } from "../lib/schemas";

export const roomLeasesRouter = Router({ mergeParams: true });
roomLeasesRouter.use(requireAuth);

const router = Router();
router.use(requireAuth);

const LEASE_SELECT = `
    SELECT l.id, l.room_id, r.name AS room_name, l.tenant_id, t.full_name AS tenant_name,
        t.phone AS tenant_phone, l.start_date, l.end_date, l.deposit, l.rent_price,
        l.people_count, l.status, l.deposit_returned
    FROM leases l
    JOIN rooms r ON r.id = l.room_id
    JOIN properties p ON p.id = r.property_id
    JOIN tenants t ON t.id = l.tenant_id
    WHERE p.owner_id = $1`;

type LeaseRow = {
    id: number;
    room_id: number;
    room_name: string,
    tenant_id: number;
    tenant_name: string;
    tenant_phone: string | null;
    start_date: string;
    end_date: string | null;
    deposit: number;
    rent_price: number;
    people_count: number;
    status: "ACTIVE" | "ENDED";
    deposit_returned: boolean;
};

type LeaseServiceRow = {
    service_id: number;
    quantity: number;
    type: string;
    note: string | null;
    unit: string;
    calc_type: string;
};

const toLease = (l: LeaseRow, services: LeaseServiceRow[] = []) => ({
    id: l.id,
    roomId: l.room_id,
    rooName: l.room_name,
    tenantId: l.tenant_id,
    tenantName: l.tenant_name,
    tenantPhone: l.tenant_phone,
    startDate: l.start_date,
    endDate: l.end_date,
    deposit: l.deposit,
    rentPrice: l.rent_price,
    peopleCount: l.people_count,
    status: l.status,
    depositReturned: l.deposit_returned,
    services: services.map((s) => ({
        serviceId: s.service_id,
        quantity: s.quantity,
        type: s.type,
        note: s.note,
        unit: s.unit,
        calcType: s.calc_type
    }))
});

async function loadLease(ownerId: number, leaseId: number) {
    const { rows } = await pool.query(`${LEASE_SELECT} AND l.id = $2`, [ownerId, leaseId]);
    if (!rows[0]) return null;
    const s = await pool.query(
        `SELECT ls.service_id, ls.quantity, s.type, s.note, s.unit, s.calc_type
        FROM lease_services ls
        JOIN services s ON s.id = ls.service_id
        WHERE ls.lease_id = $1 ORDER BY s.id`,
        [leaseId]
    );
    return toLease(rows[0], s.rows);
};

async function ownedRoom(ownerId: number, roomId: number) {
    const { rows } = await pool.query(
        `SELECT r.id, r.property_id, r.base_price
        FROM rooms r
        JOIN properties p ON p.id = r.property_id
        WHERE r.id = $1 AND p.owner_id = $2`,
        [roomId, ownerId]
    );
    return rows[0] as { id: number; property_id: number; base_price: number } | undefined;
}

type ServiceItem = { serviceId: number; quantity: number };

async function checkServices(c: PoolClient, propertyId: number, items: ServiceItem[]) {
    if (items.length === 0) return;
    const ids = items.map((i) => i.serviceId);
    const { rows } = await c.query(
        `SELECT count(*)::int AS n FROM services
        WHERE id = ANY($1::int[]) AND property_id = $2 AND is_active`,
        [ids, propertyId]
    );
    if (rows[0].n !== ids.length) throw new HttpError(400, "Dịch vụ không hợp lệ");
}

async function insertServices(c: PoolClient, leaseId: number, items: ServiceItem[]) {
    for (const i of items) {
        await c.query(
            `INSERT INTO lease_services (lease_id, service_id, quantity)
            VALUES ($1, $2, $3)`,
            [leaseId, i.serviceId, i.quantity]
        );
    }
}

const serviceItems = z
    .array(
        z.object({
            serviceId: z.number().int().positive().max(2147483647),
            quantity: z.number().int().min(0).max(20)
        })
    )
    .max(30)
    .refine((a) => new Set(a.map((x) => x.serviceId)).size === a.length, "Dịch vụ bị trùng");


const createSchema = z
    .object({
        tenantId: z.number().int().positive().max(2147483647).optional(),
        tenant: tenantSchema.optional(),
        startDate: dateStr,
        deposit: z.number().int().min(0).max(1_000_000_000).default(0),
        rentPrice: z.number().int().min(0).max(100_000_000).optional(),
        peopleCount: z.number().int().min(1).max(20).default(1),
        services: serviceItems.default([])
    })
    .refine((d) => (d.tenantId !== undefined) !== (d.tenant !== undefined), {
        message: "Chọn khách có sẵn hoặc nhập khách mới",
        path: ["tenant"]
    });

const updateSchema = z.object({
    rentPrice: z.number().int().min(0).max(100_000_000),
    peopleCount: z.number().int().min(1).max(20),
    deposit: z.number().int().min(0).max(1_000_000_000),
    services: serviceItems.optional(),
});

const endSchema = z.object({
    endDate: dateStr,
    depositReturned: z.boolean().default(false),
});

const roomIdOf = (req: Request) =>
    parseId((req.params as Record<string, unknown>).roomId);
const roomNotFound = () => new HttpError(404, "Không tìm thấy phòng");
const leaseNotFound = () => new HttpError(404, "Không tìm thấy hợp đồng");

roomLeasesRouter.get("/", async (req, res) => {
    const roomId = roomIdOf(req);
    const room = roomId ? await ownedRoom(req.user!.id, roomId) : undefined;
    if (!room) throw roomNotFound();

    const { rows } = await pool.query(
        `${LEASE_SELECT} AND l.room_id = $2 ORDER BY l.start_date DESC, l.id DESC`,
        [req.user!.id, room.id]
    );
    res.json({ leases: rows.map((r) => toLease(r)) });
});

roomLeasesRouter.post("/", async (req, res) => {
    const ownerId = req.user!.id;
    const roomId = roomIdOf(req);
    const room = roomId ? await ownedRoom(ownerId, roomId) : undefined;
    if (!room) throw roomNotFound();

    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalid(res, parsed.error);
    const d = parsed.data;

    const leaseId = await withTx(async (c) => {
        await checkServices(c, room.property_id, d.services);

        let tenantId: number;
        if (d.tenantId !== undefined) {
            const t = await c.query(`
                SELECT id
                FROM tenants
                WHERE id = $1 AND property_id = $2`,
                [d.tenantId, room.property_id]
            );
            if (!t.rows[0]) throw new HttpError(404, "Không tìm thấy người thuê");
            tenantId = t.rows[0].id;
        } else {
            const n = d.tenant!;
            const t = await c.query(
                `INSERT INTO tenants (property_id, full_name, phone, id_number, note)
                VALUES ($1, $2, $3, $4, $5)
                RETURNING id`,
                [room.property_id, n.fullName, n.phone ?? null, n.idNumber ?? null, n.note ?? null]
            );
            tenantId = t.rows[0].id;
        }

        let newLeaseId: number;
        try {
            const l = await c.query(
                `INSERT INTO leases (room_id, tenant_id, start_date, deposit, rent_price, people_count)
                VALUES ($1, $2, $3, $4, $5, $6)
                RETURNING id`,
                [room.id, tenantId, d.startDate, d.deposit, d.rentPrice ?? room.base_price, d.peopleCount]
            );
            newLeaseId = l.rows[0].id;
        } catch (e) {
            if (pgCode(e) === "23505") throw new HttpError(409, "Phòng đang có người thuê");
            throw e;
        }

        await insertServices(c, newLeaseId, d.services);
        return newLeaseId;
    })

    res.status(201).json({ lease: await loadLease(ownerId, leaseId) });
});

router.get("/:id", async (req, res) => {
    const id = parseId(req.params.id);
    const lease = id ? await loadLease(req.user!.id, id) : null;
    if (!lease) throw leaseNotFound();
    res.json({ lease });
});

router.put("/:id", async (req, res) => {
    const ownerId = req.user!.id;
    const id = parseId(req.params.id);
    const lease = id ? await loadLease(ownerId, id) : null;
    if (!lease) throw leaseNotFound();
    if (lease.status !== "ACTIVE") throw new HttpError(409, "Hợp đồng đã kết thúc, không thể sửa");

    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalid(res, parsed.error);
    const d = parsed.data;

    const room = await ownedRoom(ownerId, lease.roomId);
    if (!room) throw roomNotFound();

    await withTx(async (c) => {
        await c.query(
            `UPDATE leases SET rent_price = $1, people_count = $2, deposit = $3
            WHERE id = $4 AND status = 'ACTIVE'`,
            [d.rentPrice, d.peopleCount, d.deposit, id]
        );
        if (d.services) {
            await checkServices(c, room.property_id, d.services);
            await c.query("DELETE FROM lease_services WHERE lease_id = $1", [lease.id]);
            await insertServices(c, lease.id, d.services);
        }
    });

    res.json({ lease: await loadLease(ownerId, lease.id) });
})

router.post("/:id/end", async (req, res) => {
    const ownerId = req.user!.id;
    const id = parseId(req.params.id);
    const lease = id ? await loadLease(ownerId, id) : null;
    if (!lease) throw leaseNotFound();
    if (lease.status !== "ACTIVE") throw new HttpError(409, "Hợp đồng đã kết thúc");

    const parsed = endSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalid(res, parsed.error);
    const d = parsed.data;

    if (d.endDate < lease.startDate) throw new HttpError(400, "Ngày trả phòng trước ngày vào ở");

    await pool.query(
        `UPDATE leases SET status = 'ENDED', end_date = $1, deposit_returned = $2
        WHERE id = $3 AND status = 'ACTIVE'`,
        [d.endDate, d.depositReturned && lease.deposit > 0, lease.id]
    );
    res.json({ lease: await loadLease(ownerId, lease.id) });
})

export default router;