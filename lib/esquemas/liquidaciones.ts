import { z } from 'zod';

const regexPeriodo = /^\d{4}-(0[1-9]|1[0-2])$/;

export const esquemaCrearLiquidacion = z
  .object({
    periodo: z.string().regex(regexPeriodo, 'Usá el formato AAAA-MM.'),
    tipo: z.enum(['q1', 'q2', 'mensual']),
    presentismoModo: z.enum(['auto', 'si', 'no']).optional().default('auto'),
    netoOficial: z.number().int().min(0).nullable().optional(),
    observacion: z.string().trim().max(500).nullable().optional()
  })
  .strict();

export const esquemaEditarLiquidacion = z
  .object({
    presentismoModo: z.enum(['auto', 'si', 'no']).optional(),
    netoOficial: z.number().int().min(0).nullable().optional(),
    observacion: z.string().trim().max(500).nullable().optional()
  })
  .strict();

export const esquemaAnularLiquidacion = z
  .object({
    motivo: z.string().trim().min(5, 'Indicá un motivo de al menos 5 caracteres.').max(400)
  })
  .strict();

export type CrearLiquidacionInput = z.infer<typeof esquemaCrearLiquidacion>;
export type EditarLiquidacionInput = z.infer<typeof esquemaEditarLiquidacion>;
export type AnularLiquidacionInput = z.infer<typeof esquemaAnularLiquidacion>;
