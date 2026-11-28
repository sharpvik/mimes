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

export async function one<T extends QueryResultRow>(text: string, params: unknown[] = []): Promise<T | undefined> {
  return (await query<T>(text, params))[0];
}
