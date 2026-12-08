import bcrypt from "bcryptjs";
import { pool } from "../db";
import { normalizePhone } from "../lib/phone";

async function main() {
    const [phoneArg, password, fullName, propertyName] = process.argv.slice(2);
    const phone = phoneArg ? normalizePhone(phoneArg) : null;

    if (!phone || !password || password.length < 8 || password.length > 72) {
        console.error('Cách dùng: npm run create-owner -- <SĐT> <Password 8-72 ký tự> "<Họ tên>" "<Tên nhà trọ>"');
        process.exitCode = 1;
        return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const u = await client.query(
            `INSERT INTO users (phone, full_name, password_hash)
            VALUES ($1, $2, $3)
            ON CONFLICT (phone) DO NOTHING
            RETURNING id`,
            [phone, fullName ?? null, passwordHash]
        );
        if (u.rows.length === 0) {
            await client.query("ROLLBACK");
            console.error("SĐT này đã có tài khoản");
            process.exitCode = 1;
            return;
        }
        await client.query(
            `INSERT INTO properties (owner_id, name)
            VALUES ($1, $2)`,
            [u.rows[0].id, propertyName ?? "Nhà trọ của tôi"]
        );
        await client.query("COMMIT");
        console.log(`Đã tạo chủ trọ id=${u.rows[0].id}, SĐT ${phone}`);
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

main()
    .catch((e) => {
        console.error("Lỗi:", e.message);
        process.exitCode = 1;
    })
    .finally(() => pool.end());