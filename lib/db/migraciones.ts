import { migrate } from 'drizzle-orm/libsql/migrator';
import path from 'node:path';
import { obtenerDb } from './index';

/**
 * Ejecuta las migraciones generadas por drizzle-kit sobre la base activa
 * (SQLite local o Turso libSQL remota).
 */
export async function ejecutarMigraciones() {
  const db = obtenerDb();
  const migrationsFolder = path.resolve(process.cwd(), 'drizzle');
  await migrate(db, { migrationsFolder });
}
