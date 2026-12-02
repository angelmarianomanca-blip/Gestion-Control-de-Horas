import { NextResponse } from 'next/server';
import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { previsualizarClasificacionJornada } from '@/lib/servicios/jornadas';

export const runtime = 'nodejs';

export const POST = conRuta({}, async ({ req, usuario }) => {
  const body = await leerJsonBody(req);
  const res = await previsualizarClasificacionJornada(usuario!, body);
  return NextResponse.json(res, { status: 200 });
});
