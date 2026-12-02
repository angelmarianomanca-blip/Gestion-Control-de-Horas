import 'dotenv/config';
import { ejecutarMigraciones } from '../lib/db/migraciones';

async function main() {
  console.log('[SIGCH] Ejecutando migraciones de base de datos...');
  await ejecutarMigraciones();
  console.log('[SIGCH] Migraciones aplicadas correctamente.');
  process.exit(0);
}

main().catch((err) => {
  console.error('[SIGCH] Error al migrar:', err);
  process.exit(1);
});
