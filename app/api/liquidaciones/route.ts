import { NextResponse } from 'next/server';
import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { crearLiquidacion, listarLiquidaciones } from '@/lib/servicios/liquidaciones';

export const runtime = 'nodejs';

export const GET = conRuta({}, async ({ req, usuario }) => {
  const anio = req.nextUrl.searchParams.get('anio') || undefined;
  const tipo = req.nextUrl.searchParams.get('tipo') || undefined;
  const estado = req.nextUrl.searchParams.get('estado') || undefined;
  const data = await listarLiquidaciones(usuario!, { anio, tipo, estado });
  return NextResponse.json({ data }, { status: 200 });
});

export const POST = conRuta({}, async ({ req, usuario }) => {
  const body = await leerJsonBody(req);
  const creada = await crearLiquidacion(usuario!, body);
  return NextResponse.json(creada, { status: 201 });
});
