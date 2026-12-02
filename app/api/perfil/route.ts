import { NextResponse } from 'next/server';
import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { guardarPerfil, obtenerPerfil } from '@/lib/servicios/perfiles';

export const runtime = 'nodejs';

export const GET = conRuta({}, async ({ usuario }) => {
  const perfil = await obtenerPerfil(usuario!);
  return NextResponse.json({ perfil }, { status: 200 });
});

export const PUT = conRuta({}, async ({ req, usuario }) => {
  const body = await leerJsonBody(req);
  const perfil = await guardarPerfil(usuario!, body);
  return NextResponse.json({ perfil }, { status: 200 });
});
