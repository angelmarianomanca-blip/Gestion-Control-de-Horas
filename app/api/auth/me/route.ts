import { NextResponse } from 'next/server';
import { conRuta } from '@/lib/http/ruta';
import { obtenerResumenUsuario } from '@/lib/servicios/autenticacion';

export const runtime = 'nodejs';

export const GET = conRuta({}, async ({ usuario }) => {
  const resumen = await obtenerResumenUsuario(usuario!);
  return NextResponse.json(resumen, { status: 200 });
});
