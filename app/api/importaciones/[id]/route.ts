import { NextResponse } from 'next/server';
import { ApiError } from '@/lib/errores';
import { conRuta, leerJsonBody } from '@/lib/http/ruta';
import { editarImportacionConvenio } from '@/lib/servicios/importaciones-convenio';
import {
  editarImportacionHorarios,
  obtenerImportacionPorId
} from '@/lib/servicios/importaciones-horarios';

export const runtime = 'nodejs';

export const GET = conRuta<{ id: string }>({}, async ({ params, usuario }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Importación no encontrada.');
  }
  const imp = await obtenerImportacionPorId(usuario!, id);
  return NextResponse.json(imp, { status: 200 });
});

export const PATCH = conRuta<{ id: string }>({}, async ({ req, params, usuario }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Importación no encontrada.');
  }
  const actual = await obtenerImportacionPorId(usuario!, id);
  const body = await leerJsonBody(req);

  const editada =
    actual.tipo === 'convenio'
      ? await editarImportacionConvenio(usuario!, id, body)
      : await editarImportacionHorarios(usuario!, id, body);

  return NextResponse.json(editada, { status: 200 });
});
