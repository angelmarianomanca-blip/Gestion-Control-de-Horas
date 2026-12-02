import { NextResponse } from 'next/server';
import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { crearEscala, listarEscalas } from '@/lib/servicios/escalas';

export const runtime = 'nodejs';

export const GET = conRuta({}, async () => {
  const data = await listarEscalas();
  return NextResponse.json({ data }, { status: 200 });
});

export const POST = conRuta({ rol: 'admin' }, async ({ req, usuario }) => {
  const body = await leerJsonBody(req);
  const creada = await crearEscala(usuario!, body, { origen: 'manual' });
  return NextResponse.json(creada, { status: 201 });
});
