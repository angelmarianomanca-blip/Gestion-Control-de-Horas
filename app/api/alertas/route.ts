import { NextResponse } from 'next/server';
import { obtenerMesActualArgentina } from '@/lib/formato';
import { conRuta } from '@/lib/http/ruta';
import { calcularAlertasUsuario } from '@/lib/servicios/alertas';

export const runtime = 'nodejs';

export const GET = conRuta({}, async ({ usuario }) => {
  const alertas = await calcularAlertasUsuario(usuario!, obtenerMesActualArgentina());
  return NextResponse.json(alertas, {
    status: 200,
    headers: { 'Cache-Control': 'private, max-age=30' }
  });
});
