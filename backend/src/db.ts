import 'dotenv/config';
import { Pool, types, type PoolClient } from 'pg';

types.setTypeParser(1082, (v: string) => v);

const url = process.env.DATABASE_URL;

export const pool = new Pool({ connectionString: url });

export async function withTx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const result = await fn(client);
        await client.query("COMMIT");
        return result;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}