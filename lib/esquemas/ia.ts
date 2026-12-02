import { z } from 'zod';

const regexFechaISO = /^\d{4}-\d{2}-\d{2}$/;
const regexHora = /^([01]\d|2[0-3]):[0-5]\d$/;
const regexPeriodo = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Normaliza horas devueltas por Gemini (ej. "9:00" -> "09:00", "16.30" -> "16:30",
 * "24:00" -> "00:00", "16:30:00" -> "16:30", "" / "--:--" -> null).
 */
function normalizarHoraOpcional(val: unknown): unknown {
  if (val === null || val === undefined) return null;
  if (typeof val !== 'string') return val;
  const s = val.trim();
  if (!s || s === '--:--' || /^(null|none|n\/a|libre|franco|vacaciones|-)$/i.test(s)) {
    return null;
  }
  // Quitar segundos si vienen (HH:mm:ss) y reemplazar punto por dos puntos
  const limpio = s.replace('.', ':').replace(/^(\d{1,2}:\d{2}):\d{2}$/, '$1');
  const m = /^(\d{1,2}):(\d{2})$/.exec(limpio);
  if (!m) return s;
  let hh = Number(m[1]);
  const mm = m[2];
  if (hh === 24 && mm === '00') hh = 0;
  return `${String(hh).padStart(2, '0')}:${mm}`;
}

/**
 * Normaliza fechas devueltas por Gemini (ej. "2026-11-30T00:00:00Z" o "30/11/2026" -> "2026-11-30").
 */
function normalizarFechaISO(val: unknown): unknown {
  if (typeof val !== 'string') return val;
  const s = val.trim();
  const isoPrefix = /^(\d{4}-\d{2}-\d{2})/.exec(s);
  if (isoPrefix) return isoPrefix[1];
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }
  return s;
}

function normalizarFechaOpcional(val: unknown): unknown {
  if (val === null || val === undefined) return null;
  if (typeof val !== 'string') return null;
  const norm = normalizarFechaISO(val);
  if (typeof norm === 'string' && regexFechaISO.test(norm)) return norm;
  return null;
}

function normalizarProbabilidad(defecto: number) {
  return z.preprocess((val) => {
    if (val === null || val === undefined || val === '') return defecto;
    const n = typeof val === 'number' ? val : Number(val);
    if (!Number.isFinite(n)) return defecto;
    const norm = n > 1 && n <= 100 ? n / 100 : n;
    return Math.min(1, Math.max(0, norm));
  }, z.number().min(0).max(1));
}

export const esquemaTurnoIa = z.object({
  fecha: z.preprocess(normalizarFechaISO, z.string().regex(regexFechaISO)),
  entrada: z.preprocess(normalizarHoraOpcional, z.string().regex(regexHora).nullable().optional()),
  salida: z.preprocess(normalizarHoraOpcional, z.string().regex(regexHora).nullable().optional()),
  esFranco: z.preprocess((v) => Boolean(v), z.boolean()),
  esVacaciones: z
    .boolean()
    .nullable()
    .optional()
    .transform((v) => Boolean(v)),
  extrasAntesMin: z.number().int().min(0).max(480).nullable().optional().transform((v) => v ?? 0),
  extrasDespuesMin: z.number().int().min(0).max(480).nullable().optional().transform((v) => v ?? 0),
  gerenteAutoriza: z.string().max(120).nullable().optional().transform((v) => v ?? ''),
  textoOriginal: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? ''),
  confianza: normalizarProbabilidad(0.9)
});

export const esquemaRespuestaIaHorarios = z.object({
  empleadoEncontrado: z.boolean(),
  nombreDetectado: z.string().nullable().optional(),
  coincidencia: normalizarProbabilidad(0),
  periodoDetectado: z
    .object({
      desde: z.preprocess(normalizarFechaOpcional, z.string().regex(regexFechaISO).nullable().optional()),
      hasta: z.preprocess(normalizarFechaOpcional, z.string().regex(regexFechaISO).nullable().optional())
    })
    .nullable()
    .optional(),
  turnos: z.array(esquemaTurnoIa).nullable().optional().transform((v) => v ?? []),
  empleadosDetectados: z.array(z.string()).nullable().optional().transform((v) => v ?? []),
  advertencias: z.array(z.string()).nullable().optional().transform((v) => v ?? [])
});

export const esquemaRespuestaIaConvenio = z.object({
  convenio: z.string().nullable().optional().transform((v) => v || '329/2000'),
  rama: z.string().nullable().optional().transform((v) => v || 'Servicios Rápidos'),
  mesVigencia: z.preprocess(
    (v) => (typeof v === 'string' && regexPeriodo.test(v.trim()) ? v.trim() : null),
    z.string().regex(regexPeriodo).nullable().optional()
  ),
  filas: z.array(
    z.object({
      puestos: z
        .array(
          z.object({
            codigo: z.number().int().positive(),
            nombre: z.string().min(1)
          })
        )
        .min(1),
      basicoMensual: z.number().positive(),
      noRemMensual: z.number().min(0),
      valorHora: z.number().positive(),
      noRemHora: z.number().min(0)
    })
  ),
  jornadaNocturna: z
    .object({
      valorHora: z.number().min(0),
      noRemHora: z.number().min(0)
    })
    .nullable()
    .optional(),
  articulos: z
    .object({
      presentismoPct: z.number().min(0).max(100).nullable().optional().transform((v) => v ?? undefined),
      antiguedadPctPorAnio: z.number().min(0).max(100).nullable().optional().transform((v) => v ?? undefined),
      antiguedadAniosMinimos: z.number().int().min(0).max(50).nullable().optional().transform((v) => v ?? undefined),
      feriadoRecargoVeces: z.number().min(0).max(5).nullable().optional().transform((v) => v ?? undefined),
      diaGremio: z.string().nullable().optional().transform((v) => v ?? undefined)
    })
    .nullable()
    .optional(),
  advertencias: z.array(z.string()).nullable().optional().transform((v) => v ?? [])
});

export const esquemaEditarImportacionHorarios = z
  .object({
    politicaConflicto: z.enum(['omitir', 'reemplazar']).optional(),
    turnos: z.array(esquemaTurnoIa).optional()
  })
  .strict();

export const esquemaEditarImportacionConvenio = z
  .object({
    nombre: z.string().trim().min(3).max(160).optional(),
    vigenciaDesde: z.string().regex(regexPeriodo).optional(),
    adicNocturnoHora: z.number().int().min(0).optional(),
    adicNocturnoNoRemHora: z.number().int().min(0).optional(),
    filas: z
      .array(
        z.object({
          orden: z.number().int().positive(),
          puestos: z.array(z.object({ codigo: z.number().int().positive(), nombre: z.string().min(1) })).min(1),
          basicoMensual: z.number().int().positive(),
          noRemMensual: z.number().int().min(0),
          valorHora: z.number().int().positive(),
          noRemHora: z.number().int().min(0),
          baseObraSocialMensual: z.number().int().positive().optional()
        })
      )
      .optional()
  })
  .strict();

export type RespuestaIaHorarios = z.infer<typeof esquemaRespuestaIaHorarios>;
export type RespuestaIaConvenio = z.infer<typeof esquemaRespuestaIaConvenio>;
export type TurnoIa = z.infer<typeof esquemaTurnoIa>;
