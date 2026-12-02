import { z } from 'zod';

const regexFechaISO = /^\d{4}-\d{2}-\d{2}$/;
const regexHora = /^([01]\d|2[0-3]):[0-5]\d$/;
const regexPeriodo = /^\d{4}-(0[1-9]|1[0-2])$/;

export const esquemaTurnoIa = z.object({
  fecha: z.string().regex(regexFechaISO),
  entrada: z.string().regex(regexHora).nullable().optional(),
  salida: z.string().regex(regexHora).nullable().optional(),
  esFranco: z.boolean(),
  esVacaciones: z.boolean().optional(),
  extrasAntesMin: z.number().int().min(0).max(480).optional().default(0),
  extrasDespuesMin: z.number().int().min(0).max(480).optional().default(0),
  gerenteAutoriza: z.string().max(120).optional().default(''),
  textoOriginal: z.string().default(''),
  confianza: z.number().min(0).max(1)
});

export const esquemaRespuestaIaHorarios = z.object({
  empleadoEncontrado: z.boolean(),
  nombreDetectado: z.string().nullable().optional(),
  coincidencia: z.number().min(0).max(1).optional().default(0),
  periodoDetectado: z
    .object({
      desde: z.string().regex(regexFechaISO).nullable().optional(),
      hasta: z.string().regex(regexFechaISO).nullable().optional()
    })
    .nullable()
    .optional(),
  turnos: z.array(esquemaTurnoIa).default([]),
  empleadosDetectados: z.array(z.string()).default([]),
  advertencias: z.array(z.string()).default([])
});

export const esquemaRespuestaIaConvenio = z.object({
  convenio: z.string().default('329/2000'),
  rama: z.string().default('Servicios Rápidos'),
  mesVigencia: z.string().regex(regexPeriodo).nullable().optional(),
  filas: z.array(
    z.object({
      puestos: z.array(
        z.object({
          codigo: z.number().int().positive(),
          nombre: z.string().min(1)
        })
      ).min(1),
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
      presentismoPct: z.number().min(0).max(100).optional(),
      antiguedadPctPorAnio: z.number().min(0).max(100).optional(),
      antiguedadAniosMinimos: z.number().int().min(0).max(50).optional(),
      feriadoRecargoVeces: z.number().min(0).max(5).optional(),
      diaGremio: z.string().optional()
    })
    .nullable()
    .optional(),
  advertencias: z.array(z.string()).default([])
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
