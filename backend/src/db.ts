import 'dotenv/config';
import { Pool } from 'pg';

const url = process.env.DATABASE_URL;

export const pool = new Pool({ connectionString: url });