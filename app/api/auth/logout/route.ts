import { conRuta } from '@/lib/http/ruta';
import { borrarCookieSesion } from '@/lib/http/sesion';

export const runtime = 'nodejs';

export const POST = conRuta({}, async () => {
  await borrarCookieSesion();
  return new Response(null, { status: 204 });
});
