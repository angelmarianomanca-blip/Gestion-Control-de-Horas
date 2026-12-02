import { z } from 'zod';

const regexFechaISO = /^\d{4}-\d{2}-\d{2}$/;

export const esquemaCrearFeriado = z
  .object({
    fecha: z.string().regex(regexFechaISO, 'Usá el formato AAAA-MM-DD.'),
    nombre: z.string().trim().min(2, 'Ingresá el nombre del feriado.').max(160),
    tipo: z.enum(['nacional', 'no_laborable', 'gremio']),
    aplicaRecargo: z.boolean().default(true),
    activo: z.boolean().optional().default(true)
  })
  .strict();

export const esquemaEditarFeriado = z
  .object({
    fecha: z.string().regex(regexFechaISO, 'Usá el formato AAAA-MM-DD.').optional(),
    nombre: z.string().trim().min(2).max(160).optional(),
    tipo: z.enum(['nacional', 'no_laborable', 'gremio']).optional(),
    aplicaRecargo: z.boolean().optional(),
    activo: z.boolean().optional()
  })
  .strict();

export type CrearFeriadoInput = z.infer<typeof esquemaCrearFeriado>;
export type EditarFeriadoInput = z.infer<typeof esquemaEditarFeriado>;
