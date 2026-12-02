import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const url = process.env.DATABASE_URL || 'file:./data/sigch.db';
if (!url.startsWith('file:')) {
  console.error('[SIGCH] db:reset solo puede ejecutarse sobre bases SQLite locales (file:...).');
  process.exit(1);
}

const filePath = path.resolve(url.replace(/^file:/, ''));
for (const suffix of ['', '-wal', '-shm', '-journal']) {
  const target = `${filePath}${suffix}`;
  if (fs.existsSync(target)) {
    fs.unlinkSync(target);
    console.log(`[SIGCH] Eliminado: ${target}`);
  }
}

execSync('pnpm run db:migrate && pnpm run db:seed', { stdio: 'inherit' });
