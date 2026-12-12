import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import { app } from "../src/app";
import { pool } from "../src/db";

const PASSWORD = "TestPass12345";
const PHONES = ["0900000011", "0900000012"];
const PROPS = `SELECT p.id FROM properties p JOIN users u ON u.id = p.owner_id WHERE u.phone = ANY($1)`;

async function cleanup() {
    await pool.query(
        `DELETE FROM lease_services WHERE lease_id IN (
       SELECT l.id FROM leases l JOIN rooms r ON r.id = l.room_id WHERE r.property_id IN (${PROPS}))`,
        [PHONES]
    );
    await pool.query(
        `DELETE FROM leases WHERE room_id IN (SELECT id FROM rooms WHERE property_id IN (${PROPS}))`,
        [PHONES]
    );
    await pool.query(`DELETE FROM tenants WHERE property_id IN (${PROPS})`, [PHONES]);
    await pool.query(`DELETE FROM services WHERE property_id IN (${PROPS})`, [PHONES]);
    await pool.query(`DELETE FROM rooms WHERE property_id IN (${PROPS})`, [PHONES]);
    await pool.query(
        `DELETE FROM properties WHERE owner_id IN (SELECT id FROM users WHERE phone = ANY($1))`,
        [PHONES]
    );
    await pool.query(`DELETE FROM users WHERE phone = ANY($1)`, [PHONES]);
}

async function createOwner(phone: string, propertyName: string) {
    const hash = await bcrypt.hash(PASSWORD, 4);
    const u = await pool.query(
        "INSERT INTO users (phone, password_hash, full_name) VALUES ($1, $2, $3) RETURNING id",
        [phone, hash, `Test ${phone}`]
    );
    const p = await pool.query(
        "INSERT INTO properties (owner_id, name) VALUES ($1, $2) RETURNING id",
        [u.rows[0].id, propertyName]
    );
    return { userId: u.rows[0].id as number, propertyId: p.rows[0].id as number };
}

async function login(phone: string) {
    const agent = request.agent(app);
    await agent.post("/api/auth/login").send({ phone, password: PASSWORD }).expect(200);
    return agent;
}

async function createWifiService(propertyId: number) {
    const r = await pool.query(
        `INSERT INTO services (property_id, type, unit, calc_type)
     VALUES ($1, 'WIFI', 'phòng', 'PER_ROOM') RETURNING id`,
        [propertyId]
    );
    return r.rows[0].id as number;
}

describe("Người thuê và hợp đồng", () => {
    let A: { userId: number; propertyId: number };
    let B: { userId: number; propertyId: number };
    let agentA: ReturnType<typeof request.agent>;
    let agentB: ReturnType<typeof request.agent>;
    let roomA: number;
    let roomB: number;
    let svcA: number;
    let svcB: number;
    let leaseA: number;
    let tenantA: number;

    beforeAll(async () => {
        await cleanup();
        A = await createOwner(PHONES[0], "Nhà A");
        B = await createOwner(PHONES[1], "Nhà B");
        agentA = await login(PHONES[0]);
        agentB = await login(PHONES[1]);
        roomA = (await agentA.post("/api/rooms").send({ name: "P101", basePrice: 2500000 }).expect(201)).body.room.id;
        roomB = (await agentB.post("/api/rooms").send({ name: "P101", basePrice: 1800000 }).expect(201)).body.room.id;
        svcA = await createWifiService(A.propertyId);
        svcB = await createWifiService(B.propertyId);
    });

    afterAll(async () => {
        await cleanup();
        await pool.end();
    });

    it("tạo hợp đồng kèm khách mới, giá thuê mặc định là giá niêm yết", async () => {
        const r = await agentA
            .post(`/api/rooms/${roomA}/leases`)
            .send({
                tenant: { fullName: "Nguyễn Văn A", phone: "0912 345 678", idNumber: "079123456789" },
                startDate: "2026-12-01",
                deposit: 2500000,
                services: [{ serviceId: svcA, quantity: 1 }],
            })
            .expect(201);
        leaseA = r.body.lease.id;
        tenantA = r.body.lease.tenantId;

        expect(r.body.lease.rentPrice).toBe(2500000);
        expect(r.body.lease.startDate).toBe("2026-12-01"); // không lệch ngày do múi giờ
        expect(r.body.lease.status).toBe("ACTIVE");
        expect(r.body.lease.services).toHaveLength(1);

        const room = await agentA.get(`/api/rooms/${roomA}`).expect(200);
        expect(room.body.room.status).toBe("OCCUPIED");
        expect(room.body.room.tenantName).toBe("Nguyễn Văn A");
    });

    it("phòng đang có người thì báo 409 và không tạo thêm khách (rollback)", async () => {
        const count = async () =>
            (await pool.query("SELECT count(*)::int AS n FROM tenants WHERE property_id = $1", [A.propertyId])).rows[0].n;
        const before = await count();

        await agentA
            .post(`/api/rooms/${roomA}/leases`)
            .send({ tenant: { fullName: "Khách thừa" }, startDate: "2026-12-05" })
            .expect(409);

        expect(await count()).toBe(before);
    });

    it("chủ B không thao tác được trên phòng, hợp đồng, khách của A (404) và dữ liệu không đổi", async () => {
        await agentB.post(`/api/rooms/${roomA}/leases`).send({ tenant: { fullName: "X" }, startDate: "2026-12-01" }).expect(404);
        await agentB.get(`/api/rooms/${roomA}/leases`).expect(404);
        await agentB.get(`/api/leases/${leaseA}`).expect(404);
        await agentB.put(`/api/leases/${leaseA}`).send({ rentPrice: 1, peopleCount: 1, deposit: 0 }).expect(404);
        await agentB.post(`/api/leases/${leaseA}/end`).send({ endDate: "2026-12-31" }).expect(404);
        await agentB.get(`/api/tenants/${tenantA}`).expect(404);
        await agentB.put(`/api/tenants/${tenantA}`).send({ fullName: "HACK" }).expect(404);
        await agentB.delete(`/api/tenants/${tenantA}`).expect(404);

        const still = await agentA.get(`/api/leases/${leaseA}`).expect(200);
        expect(still.body.lease.rentPrice).toBe(2500000);
        expect(still.body.lease.status).toBe("ACTIVE");
        const t = await agentA.get(`/api/tenants/${tenantA}`).expect(200);
        expect(t.body.tenant.fullName).toBe("Nguyễn Văn A");
    });

    it("chủ B không dùng được khách và dịch vụ của A", async () => {
        await agentB.post(`/api/rooms/${roomB}/leases`).send({ tenantId: tenantA, startDate: "2026-12-01" }).expect(404);
        await agentB
            .post(`/api/rooms/${roomB}/leases`)
            .send({ tenant: { fullName: "B1" }, startDate: "2026-12-01", services: [{ serviceId: svcA, quantity: 1 }] })
            .expect(400);

        // dịch vụ của chính B thì dùng được, và các lần lỗi trên không để lại khách "mồ côi"
        const list = await agentB.get("/api/tenants").expect(200);
        expect(list.body.tenants).toHaveLength(0);
        await agentB.get(`/api/rooms/${roomB}`).expect(200);
        expect(svcB).toBeGreaterThan(0);
    });

    it("danh sách khách tách theo chủ trọ, che CCCD; chi tiết thì đầy đủ", async () => {
        const listA = await agentA.get("/api/tenants").expect(200);
        expect(listA.body.tenants).toHaveLength(1);
        const t = listA.body.tenants[0];
        expect(t.phone).toBe("0912345678"); // SĐT đã chuẩn hóa
        expect(t.idNumberMasked).toBe("079*****6789");
        expect(t.idNumber).toBeUndefined();
        expect(t.rooms).toEqual(["P101"]);

        const detail = await agentA.get(`/api/tenants/${tenantA}`).expect(200);
        expect(detail.body.tenant.idNumber).toBe("079123456789");

        const listB = await agentB.get("/api/tenants").expect(200);
        expect(listB.body.tenants).toHaveLength(0);
    });

    it("sửa hợp đồng: đổi giá thuê, số người, danh sách dịch vụ", async () => {
        const r = await agentA
            .put(`/api/leases/${leaseA}`)
            .send({ rentPrice: 2300000, peopleCount: 2, deposit: 2500000, services: [] })
            .expect(200);
        expect(r.body.lease.rentPrice).toBe(2300000);
        expect(r.body.lease.peopleCount).toBe(2);
        expect(r.body.lease.services).toHaveLength(0);

        await agentA.put(`/api/leases/${leaseA}`).send({ rentPrice: -1, peopleCount: 1, deposit: 0 }).expect(400);
    });

    it("không xóa được khách đang có hợp đồng", async () => {
        await agentA.delete(`/api/tenants/${tenantA}`).expect(409);
    });

    it("trả phòng: kiểm tra ngày, phòng trống lại, không trả hai lần, không sửa hợp đồng đã kết thúc", async () => {
        await agentA.post(`/api/leases/${leaseA}/end`).send({ endDate: "2026-11-30" }).expect(400);

        const r = await agentA
            .post(`/api/leases/${leaseA}/end`)
            .send({ endDate: "2026-12-31", depositReturned: true })
            .expect(200);
        expect(r.body.lease.status).toBe("ENDED");
        expect(r.body.lease.endDate).toBe("2026-12-31");
        expect(r.body.lease.depositReturned).toBe(true);

        const room = await agentA.get(`/api/rooms/${roomA}`).expect(200);
        expect(room.body.room.status).toBe("VACANT");

        await agentA.post(`/api/leases/${leaseA}/end`).send({ endDate: "2026-12-31" }).expect(409);
        await agentA.put(`/api/leases/${leaseA}`).send({ rentPrice: 1, peopleCount: 1, deposit: 0 }).expect(409);
    });

    it("sau khi trả phòng, cho thuê lại với khách cũ; lịch sử mới nhất xếp trước", async () => {
        await agentA
            .post(`/api/rooms/${roomA}/leases`)
            .send({ tenantId: tenantA, startDate: "2027-01-05" })
            .expect(201);

        const h = await agentA.get(`/api/rooms/${roomA}/leases`).expect(200);
        expect(h.body.leases).toHaveLength(2);
        expect(h.body.leases[0].startDate).toBe("2027-01-05");
        expect(h.body.leases[1].status).toBe("ENDED");
    });

    it("khách chưa có hợp đồng thì xóa được", async () => {
        const c = await agentA.post("/api/tenants").send({ fullName: "Khách lẻ" }).expect(201);
        await agentA.delete(`/api/tenants/${c.body.tenant.id}`).expect(200);
        await agentA.get(`/api/tenants/${c.body.tenant.id}`).expect(404);
    });

    it("dữ liệu sai thì báo 400", async () => {
        const url = `/api/rooms/${roomA}/leases`;
        const tenant = { fullName: "Khách kiểm tra" };
        await agentA.post(url).send({ tenant, startDate: "2026-02-30" }).expect(400); // ngày không tồn tại
        await agentA.post(url).send({ tenant, startDate: "01/12/2026" }).expect(400);
        await agentA.post(url).send({ startDate: "2026-12-01" }).expect(400); // thiếu khách
        await agentA.post(url).send({ tenantId: tenantA, tenant, startDate: "2026-12-01" }).expect(400); // vừa có sẵn vừa mới
        await agentA.post(url).send({ tenant: { fullName: "A", phone: "123" }, startDate: "2026-12-01" }).expect(400);
        await agentA.post(url).send({ tenant: { fullName: "A", idNumber: "12345" }, startDate: "2026-12-01" }).expect(400);
        await agentA.post(url).send({ tenant, startDate: "2026-12-01", deposit: -1 }).expect(400);
        await agentA.post("/api/tenants").send({ fullName: "" }).expect(400);
    });
});