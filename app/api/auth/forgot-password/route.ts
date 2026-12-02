import { NextResponse } from 'next/server';
import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { recuperarPassword } from '@/lib/servicios/autenticacion';

export const runtime = 'nodejs';

export const POST = conRuta({ publico: true }, async ({ req }) => {
  const body = await leerJsonBody(req);
  const res = await recuperarPassword(body);
  return NextResponse.json(res, { status: 200 });
});
