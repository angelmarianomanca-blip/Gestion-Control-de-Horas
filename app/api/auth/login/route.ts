import { NextResponse } from 'next/server';
import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { establecerCookieSesion } from '@/lib/http/sesion';
import { iniciarSesion } from '@/lib/servicios/autenticacion';

export const runtime = 'nodejs';

export const POST = conRuta({ publico: true }, async ({ req }) => {
  const body = await leerJsonBody(req);
  const usuario = await iniciarSesion(body);
  await establecerCookieSesion(usuario.id);
  return NextResponse.json(usuario, { status: 200 });
});
