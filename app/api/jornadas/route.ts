import { NextResponse } from 'next/server';
import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { crearJornada, listarJornadas } from '@/lib/servicios/jornadas';

export const runtime = 'nodejs';

export const GET = conRuta({}, async ({ req, usuario }) => {
  const mes = req.nextUrl.searchParams.get('mes') || undefined;
  const desde = req.nextUrl.searchParams.get('desde') || undefined;
  const hasta = req.nextUrl.searchParams.get('hasta') || undefined;
  const res = await listarJornadas(usuario!, { mes, desde, hasta });
  return NextResponse.json(res, { status: 200 });
});

export const POST = conRuta({}, async ({ req, usuario }) => {
  const body = await leerJsonBody(req);
  const creada = await crearJornada(usuario!, body);
  return NextResponse.json(creada, { status: 201 });
});
