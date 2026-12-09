import {
    afterAll,
    beforeAll,
    describe,
    expect,
    it
} from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import { app } from "../src/app";
import { pool } from "../src/db";

const PASSWORD = "TestPass12345";
const PHONES = ["0900000001", "0900000002"];

async function cleanup() {
    await pool.query(
        `DELETE FROM rooms
        WHERE property_id IN (
            SELECT p.id
            FROM properties p
            JOIN users u ON u.id = p.owner_id
            WHERE u.phone = ANY($1)
        )`,
        [PHONES]
    );
    await pool.query(
        `DELETE FROM properties
        WHERE owner_id IN (
            SELECT id
            FROM users
            WHERE phone = ANY($1)
        )`,
        [PHONES]
    );
    await pool.query(
        `DELETE FROM users WHERE phone = ANY($1)`, [PHONES]
    );
}

async function createOwner(phone: string, propertyName: string) {
    const hash = await bcrypt.hash(PASSWORD, 4);
    const u = await pool.query(
        `INSERT INTO users (phone, password_hash, full_name)
        VALUES ($1, $2, $3)
        RETURNING id`,
        [phone, hash, `Test ${phone}`]
    );
    const p = await pool.query(
        `INSERT INTO properties (owner_id, name)
        VALUES ($1, $2)
        RETURNING id`,
        [u.rows[0].id, propertyName]
    );
    return {
        userId: u.rows[0].id as number,
        propertyId: p.rows[0].id as number
    }
}

async function login(phone: string) {
    const agent = request.agent(app);
    await agent.post("/api/auth/login").send({ phone, password: PASSWORD }).expect(200);
    return agent;
}

describe("Cách ly dữ liệu giữa các chủ trọ", () => {
    let A: { userId: number; propertyId: number };
    let B: { userId: number; propertyId: number };
    let agentA: ReturnType<typeof request.agent>;
    let agentB: ReturnType<typeof request.agent>;
    let roomA: number;

    beforeAll(async () => {
        await cleanup();
        A = await createOwner(PHONES[0], "Nhà A");
        B = await createOwner(PHONES[1], "Nhà B");
        agentA = await login(PHONES[0]);
        agentB = await login(PHONES[1]);
    });

    afterAll(async () => {
        await cleanup();
        await pool.end();
    });

    it("chưa đăng nhập thì bị chặn", async () => {
        await request(app).get("/api/rooms").expect(401);
        await request(app).get("/api/property").expect(401);
    });

    it("chủ A tạo phòng, chủ B không thấy trong danh sách", async () => {
        const r = await agentA.post("/api/rooms").send({ name: "P101", basePrice: 2500000 }).expect(201);
        roomA = r.body.room.id;

        const listA = await agentA.get("/api/rooms").expect(200);
        expect(listA.body.rooms).toHaveLength(1);
        const listB = await agentB.get("/api/rooms").expect(200);
        expect(listB.body.rooms).toHaveLength(0);
    });

    it("chủ B không RUD được phòng của A (404) và phòng không bị đổi", async () => {
        await agentB.get(`/api/rooms/${roomA}`).expect(404);
        await agentB.put(`/api/rooms/${roomA}`).send({ name: "HACK", basePrice: 1 }).expect(404);
        await agentB.delete(`/api/rooms/${roomA}`).expect(404);

        const still = await agentA.get(`/api/rooms/${roomA}`).expect(200);
        expect(still.body.room.name).toBe("P101");
        expect(still.body.room.basePrice).toBe(2500000);
    });

    it("hai chủ trọ được dùng cùng tên phòng", async () => {
        await agentB.post("/api/rooms").send({ name: "P101", basePrice: 1800000 }).expect(201);
    });

    it("trùng tên phòng trong cùng một nhà thì báo 409", async () => {
        await agentA.post("/api/rooms").send({ name: "P101", basePrice: 1 }).expect(409);
    });

    it("bỏ qua propertyId do client gửi (mass assignment)", async () => {
        const r = await agentA
            .post("/api/rooms")
            .send({ name: "P102", basePrice: 2000000, propertyId: B.propertyId })
            .expect(201);
        const { rows } = await pool.query("SELECT property_id FROM rooms WHERE id = $1", [r.body.room.id]);
        expect(rows[0].property_id).toBe(A.propertyId);
    });

    it("dữ liệu sai thì báo 400, id sai thì báo 404", async () => {
        await agentA.post("/api/rooms").send({ name: "", basePrice: 1 }).expect(400);
        await agentA.post("/api/rooms").send({ name: "P9", basePrice: -5 }).expect(400);
        await agentA.post("/api/rooms").send({ name: "P9", basePrice: 1.5 }).expect(400);
        await agentA.get("/api/rooms/abc").expect(404);
        await agentA.get("/api/rooms/99999999999").expect(404);
    });

    it("sửa nhà trọ của A không ảnh hưởng nhà B", async () => {
        await agentA.put("/api/property").send({ name: "Nhà A mới" }).expect(200);
        const b = await agentB.get("/api/property").expect(200);
        expect(b.body.property.name).toBe("Nhà B");
    });

    it("thông tin ngân hàng phải đủ cả hai phần", async () => {
        await agentA.put("/api/property").send({ name: "Nhà A", bankBin: "970436" }).expect(400);
        await agentA
            .put("/api/property")
            .send({ name: "Nhà A", bankBin: "970436", bankAccount: "0123456789", bankAccountName: "NGUYEN VAN A" })
            .expect(200);
    });
})