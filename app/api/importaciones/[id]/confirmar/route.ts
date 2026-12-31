import { NextResponse } from 'next/server';
import { ApiError } from '@/lib/errores';
import { conRuta } from '@/lib/http/ruta';
import { confirmarImportacionConvenio } from '@/lib/servicios/importaciones-convenio';
import {
  confirmarImportacionHorarios,
  obtenerImportacionPorId
} from '@/lib/servicios/importaciones-horarios';
import { crearLiquidacion, listarLiquidaciones } from '@/lib/servicios/liquidaciones';

export const runtime = 'nodejs';

export const POST = conRuta<{ id: string }>({}, async ({ req, params, usuario }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Importación no encontrada.');
  }

  let body: {
    politicaConflicto?: 'omitir' | 'reemplazar';
    vigenciaDesde?: string;
    emitirRecibo?: boolean;
  } = {};
  try {
    body = (await req.json()) ?? {};
  } catch {
    body = {};
  }

  const actual = await obtenerImportacionPorId(usuario!, id);
  if (actual.tipo === 'convenio') {
    const res = await confirmarImportacionConvenio(usuario!, id, body.vigenciaDesde);
    return NextResponse.json(res, { status: 200 });
  }

  const res = await confirmarImportacionHorarios(usuario!, id, body.politicaConflicto);

  let liquidacionId: number | null = null;
  if (body.emitirRecibo && actual.propuesta?.turnos?.length) {
    // Detectar quincena principal de los turnos confirmados
    const conteo = new Map<string, number>();
    for (const t of actual.propuesta.turnos as Array<{ fecha: string }>) {
      if (!t.fecha) continue;
      const periodo = t.fecha.slice(0, 7);
      const dia = Number(t.fecha.slice(8, 10));
      const tramo = dia <= 15 ? 'q1' : 'q2';
      const clave = `${periodo}|${tramo}`;
      conteo.set(clave, (conteo.get(clave) ?? 0) + 1);
    }
    const mejor = Array.from(conteo.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];
    if (mejor) {
      const [periodo, tipo] = mejor.split('|') as [string, 'q1' | 'q2'];
      try {
        const creada = await crearLiquidacion(usuario!, {
          periodo,
          tipo,
          presentismoModo: 'auto'
        });
        liquidacionId = creada.id;
      } catch {
        // Si ya existía una liquidación activa para esa quincena, redirigimos a esa
        const existentes = await listarLiquidaciones(usuario!, { tipo });
        const activa = existentes.find(
          (l) => l.periodo === periodo && l.estado !== 'anulada'
        );
        liquidacionId = activa?.id ?? null;
      }
    }
  }

  return NextResponse.json({ ...res, liquidacionId }, { status: 200 });
});
