import { readFileSync } from "fs";
import { join } from "path";
import { pool } from "./db";

async function main() {
    const sql = readFileSync(join(__dirname, "../db/schema.sql"), "utf8");
    await pool.query(sql);
    console.log("Đã tạo các bảng");
}

main()
    .catch((e) => {
        console.error("Lỗi:", e.message);
        if (e.code === "42710" || e.code === "42P07")
            console.error(
                "Database đã có dữ liệu cũ. Nếu chưa có dữ liệu thật, vào Neon > SQL Editor chạy: DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
            );
        process.exitCode = 1;
    })
    .finally(() => pool.end());