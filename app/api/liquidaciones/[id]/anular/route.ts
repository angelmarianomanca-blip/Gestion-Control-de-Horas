import { NextResponse } from 'next/server';
import { ApiError } from '@/lib/errores';
import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { anularLiquidacion } from '@/lib/servicios/liquidaciones';

export const runtime = 'nodejs';

export const POST = conRuta<{ id: string }>({}, async ({ req, params, usuario }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Liquidación no encontrada.');
  }
  const body = await leerJsonBody(req);
  const anulada = await anularLiquidacion(usuario!, id, body);
  return NextResponse.json(anulada, { status: 200 });
});
