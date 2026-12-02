import { NextResponse } from 'next/server';
import { ApiError } from '@/lib/errores';
import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { editarEscala, obtenerEscalaPorId } from '@/lib/servicios/escalas';

export const runtime = 'nodejs';

export const GET = conRuta<{ id: string }>({}, async ({ params }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Escala no encontrada.');
  }
  const escala = await obtenerEscalaPorId(id);
  return NextResponse.json(escala, { status: 200 });
});

export const PATCH = conRuta<{ id: string }>({ rol: 'admin' }, async ({ req, params, usuario }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Escala no encontrada.');
  }
  const body = await leerJsonBody(req);
  const editada = await editarEscala(usuario!, id, body);
  return NextResponse.json(editada, { status: 200 });
});
