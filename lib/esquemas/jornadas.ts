import { z } from 'zod';

const regexFechaISO = /^\d{4}-\d{2}-\d{2}$/;
const regexHora = /^([01]\d|2[0-3]):[0-5]\d$/;

export const tiposJornadaEnum = z.enum([
  'trabajada',
  'franco',
  'ausencia_injustificada',
  'ausencia_justificada',
  'licencia_anual'
]);

const baseJornada = z
  .object({
    fecha: z.string().regex(regexFechaISO, 'Usá el formato AAAA-MM-DD.'),
    tipo: tiposJornadaEnum.default('trabajada'),
    inicio: z.string().regex(regexHora, 'Usá el formato HH:mm (24 hs).').nullable().optional(),
    fin: z.string().regex(regexHora, 'Usá el formato HH:mm (24 hs).').nullable().optional(),
    programadoInicio: z.string().regex(regexHora, 'Usá el formato HH:mm.').nullable().optional(),
    programadoFin: z.string().regex(regexHora, 'Usá el formato HH:mm.').nullable().optional(),
    extrasAntesMin: z.coerce.number().int().min(0).max(480).optional().default(0),
    extrasDespuesMin: z.coerce.number().int().min(0).max(480).optional().default(0),
    gerenteAutoriza: z.string().trim().max(120).nullable().optional(),
    minutosAdicionales: z.coerce.number().int().min(0).max(960).nullable().optional(),
    observacion: z.string().trim().max(400).nullable().optional()
  })
  .strict();

export const esquemaCrearJornada = baseJornada.superRefine((data, ctx) => {
  if (data.tipo === 'trabajada') {
    if (!data.inicio && !data.programadoInicio) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['inicio'],
        message: 'Ingresá la hora de entrada (HH:mm).'
      });
    }
    if (!data.fin && !data.programadoFin) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fin'],
        message: 'Ingresá la hora de salida (HH:mm).'
      });
    }
  }
});

export const esquemaEditarJornada = baseJornada.partial().strict();

export const esquemaClasificarJornada = baseJornada;

export type TipoJornada = z.infer<typeof tiposJornadaEnum>;
export type CrearJornadaInput = z.infer<typeof esquemaCrearJornada>;
export type EditarJornadaInput = z.infer<typeof esquemaEditarJornada>;
