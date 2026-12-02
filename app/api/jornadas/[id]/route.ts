import { NextResponse } from 'next/server';
import { ApiError } from '@/lib/errores';
import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { editarJornada, eliminarJornada, obtenerJornadaPorId } from '@/lib/servicios/jornadas';

export const runtime = 'nodejs';

export const GET = conRuta<{ id: string }>({}, async ({ params, usuario }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(404, 'NO_ENCONTRADO', 'Jornada no encontrada.');
  const jornada = await obtenerJornadaPorId(usuario!, id);
  return NextResponse.json(jornada, { status: 200 });
});

export const PATCH = conRuta<{ id: string }>({}, async ({ req, params, usuario }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(404, 'NO_ENCONTRADO', 'Jornada no encontrada.');
  const body = await leerJsonBody(req);
  const editada = await editarJornada(usuario!, id, body);
  return NextResponse.json(editada, { status: 200 });
});

export const DELETE = conRuta<{ id: string }>({}, async ({ params, usuario }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(404, 'NO_ENCONTRADO', 'Jornada no encontrada.');
  await eliminarJornada(usuario!, id);
  return new Response(null, { status: 204 });
});
