import { NextResponse } from 'next/server';
import { obtenerMesActualArgentina } from '@/lib/formato';
import { conRuta } from '@/lib/http/ruta';
import { obtenerTableroMensual } from '@/lib/servicios/tablero';

export const runtime = 'nodejs';

export const GET = conRuta({}, async ({ req, usuario }) => {
  const mesParam = req.nextUrl.searchParams.get('mes') || obtenerMesActualArgentina();
  const mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(mesParam) ? mesParam : obtenerMesActualArgentina();
  const tablero = await obtenerTableroMensual(usuario!, mes);
  return NextResponse.json(tablero, { status: 200 });
});
