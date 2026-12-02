import { NextResponse } from 'next/server';
import { obtenerMesActualArgentina } from '@/lib/formato';
import { conRuta } from '@/lib/http/ruta';
import { simularLiquidacion } from '@/lib/servicios/liquidaciones';

export const runtime = 'nodejs';

export const GET = conRuta({}, async ({ req, usuario }) => {
  const periodo = req.nextUrl.searchParams.get('periodo') || obtenerMesActualArgentina();
  const tipoRaw = req.nextUrl.searchParams.get('tipo') || 'q1';
  const tipo = tipoRaw === 'q2' || tipoRaw === 'mensual' ? tipoRaw : 'q1';
  const presRaw = req.nextUrl.searchParams.get('presentismo') || 'auto';
  const presentismoModo = presRaw === 'si' || presRaw === 'no' ? presRaw : 'auto';

  const res = await simularLiquidacion(usuario!, { periodo, tipo, presentismoModo });
  return NextResponse.json(res, { status: 200 });
});
