import { NextResponse } from 'next/server';
import { obtenerDb } from '@/lib/db';
import { obtenerMesActualArgentina } from '@/lib/formato';
import { conRuta } from '@/lib/http/ruta';
import { resolverEscalaVigente } from '@/lib/servicios/escalas';

export const runtime = 'nodejs';

export const GET = conRuta({}, async ({ req }) => {
  const periodo = req.nextUrl.searchParams.get('periodo') || obtenerMesActualArgentina();
  const escala = await resolverEscalaVigente(obtenerDb(), periodo);
  return NextResponse.json(escala, { status: 200 });
});
