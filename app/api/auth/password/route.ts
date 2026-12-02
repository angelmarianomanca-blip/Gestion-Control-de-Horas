import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { cambiarPassword } from '@/lib/servicios/autenticacion';

export const runtime = 'nodejs';

export const PUT = conRuta({}, async ({ req, usuario }) => {
  const body = await leerJsonBody(req);
  await cambiarPassword(usuario!, body);
  return new Response(null, { status: 204 });
});
