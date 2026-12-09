import { createClient, type Client } from '@libsql/client';
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql';
import * as schema from './schema';
import fs from 'node:fs';
import path from 'node:path';
import { limpiarTodoElCache } from '@/lib/cache';

export type SigchDb = LibSQLDatabase<typeof schema>;
export type SigchTx = Parameters<Parameters<SigchDb['transaction']>[0]>[0];
export type DbExecutor = SigchDb | SigchTx;

declare global {
  var __sigchDbClient: Client | undefined;
  var __sigchDb: SigchDb | undefined;
}

function crearConexion(url: string, authToken?: string): { client: Client; db: SigchDb } {
  if (url.startsWith('file:')) {
    const filePath = url.replace(/^file:/, '');
    const dir = path.dirname(path.resolve(filePath));
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
  const client = createClient({
    url,
    ...(authToken ? { authToken } : {})
  });
  const db = drizzle(client, { schema });
  return { client, db };
}

export function obtenerDb(): SigchDb {
  if (!global.__sigchDb) {
    const url = process.env.DATABASE_URL || 'file:./data/sigch.db';
    const authToken = process.env.DATABASE_AUTH_TOKEN || undefined;
    const conn = crearConexion(url, authToken);
    global.__sigchDbClient = conn.client;
    global.__sigchDb = conn.db;
  }
  return global.__sigchDb;
}

export function obtenerClienteLibsql(): Client {
  obtenerDb();
  return global.__sigchDbClient!;
}

/**
 * Permite inyectar una base SQLite temporal o en memoria en tests de integración.
 */
export function configurarDbParaTests(url: string): { client: Client; db: SigchDb } {
  limpiarTodoElCache();
  const conn = crearConexion(url);
  global.__sigchDbClient = conn.client;
  global.__sigchDb = conn.db;
  return conn;
}

export function resetearConexionGlobal() {
  limpiarTodoElCache();
  if (global.__sigchDbClient) {
    global.__sigchDbClient.close();
  }
  global.__sigchDbClient = undefined;
  global.__sigchDb = undefined;
}
