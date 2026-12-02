import { NextResponse } from 'next/server';
import { ApiError } from '@/lib/errores';
import { conRuta } from '@/lib/http/ruta';
import { confirmarImportacionConvenio } from '@/lib/servicios/importaciones-convenio';
import {
  confirmarImportacionHorarios,
  obtenerImportacionPorId
} from '@/lib/servicios/importaciones-horarios';

export const runtime = 'nodejs';

export const POST = conRuta<{ id: string }>({}, async ({ req, params, usuario }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Importación no encontrada.');
  }

  let body: { politicaConflicto?: 'omitir' | 'reemplazar'; vigenciaDesde?: string } = {};
  try {
    body = (await req.json()) ?? {};
  } catch {
    body = {};
  }

  const actual = await obtenerImportacionPorId(usuario!, id);
  const res =
    actual.tipo === 'convenio'
      ? await confirmarImportacionConvenio(usuario!, id, body.vigenciaDesde)
      : await confirmarImportacionHorarios(usuario!, id, body.politicaConflicto);

  return NextResponse.json(res, { status: 200 });
});
