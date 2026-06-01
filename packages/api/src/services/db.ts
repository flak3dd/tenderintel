import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 3000,
});

export async function query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  try {
    const result = await pool.query(sql, params as never[]);
    return result.rows as T[];
  } catch (err) {
    console.warn('[db] query failed, returning empty:', (err as Error).message);
    return [];
  }
}

export async function queryOne<T>(sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export const db = { query, queryOne };
