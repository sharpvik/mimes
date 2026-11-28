import "server-only";
import { Pool, type QueryResultRow } from "pg";

// DB_URL arrives from the Gagarin `db` resource (gg deps add). The schema is
// managed by the SQL files in migrations/, applied by CI before each deploy.
const globalForDb = globalThis as unknown as { mimesPool?: Pool };

function pool(): Pool {
  if (!globalForDb.mimesPool) {
    if (!process.env.DB_URL) throw new Error("DB_URL is not set");
    globalForDb.mimesPool = new Pool({ connectionString: process.env.DB_URL, max: 10 });
  }
  return globalForDb.mimesPool;
}

export async function query<T extends QueryResultRow>(text: string, params: unknown[] = []): Promise<T[]> {
  const res = await pool().query<T>(text, params);
  return res.rows;
}

/** Runs `fn` on one connection inside BEGIN/COMMIT; any throw rolls the lot back. */
export async function transaction<T>(fn: (q: typeof query) => Promise<T>): Promise<T> {
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(async (text, params = []) => (await client.query(text, params)).rows);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export async function one<T extends QueryResultRow>(text: string, params: unknown[] = []): Promise<T | undefined> {
  return (await query<T>(text, params))[0];
}
