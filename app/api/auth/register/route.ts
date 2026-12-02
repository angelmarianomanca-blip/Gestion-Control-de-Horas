import { NextResponse } from 'next/server';
import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { establecerCookieSesion } from '@/lib/http/sesion';
import { registrarCuenta } from '@/lib/servicios/autenticacion';

export const runtime = 'nodejs';

export const POST = conRuta({ publico: true }, async ({ req }) => {
  const body = await leerJsonBody(req);
  const user = await registrarCuenta(body);
  await establecerCookieSesion(user.id);
  return NextResponse.json(user, { status: 201 });
});
