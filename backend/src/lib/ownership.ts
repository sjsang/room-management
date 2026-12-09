import { pool } from "../db";

export async function getDefaultProperty(ownerId: number) {
    const { rows } = await pool.query(
        `SELECT id, name, address, bank_bin, bank_account, bank_account_name
        FROM properties
        WHERE owner_id = $1
        ORDER BY id
        LIMIT 1`,
        [ownerId]
    );
    return rows[0] ?? null;
}