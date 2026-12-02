import { NextResponse } from 'next/server';
import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { crearFeriado, listarFeriadosPorAnio } from '@/lib/servicios/feriados';

export const runtime = 'nodejs';

export const GET = conRuta({}, async ({ req }) => {
  const anio = Number(req.nextUrl.searchParams.get('anio') || '2026');
  const data = await listarFeriadosPorAnio(Number.isInteger(anio) ? anio : 2026);
  return NextResponse.json({ anio, data }, { status: 200 });
});

export const POST = conRuta({ rol: 'admin' }, async ({ req, usuario }) => {
  const body = await leerJsonBody(req);
  const creado = await crearFeriado(usuario!, body);
  return NextResponse.json(creado, { status: 201 });
});
