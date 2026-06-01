import pg from 'pg';

// Lazy pool — initialised on first use so DATABASE_URL is read after dotenv loads
let _pool: pg.Pool | null = null;
function getPool(): pg.Pool {
  if (!_pool) {
    _pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 3000,
    });
  }
  return _pool;
}

export async function query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  try {
    const result = await getPool().query(sql, params as never[]);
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
