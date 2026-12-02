import { z } from 'zod';
import { validarCuil } from '@/lib/formato';

const regexFechaISO = /^\d{4}-\d{2}-\d{2}$/;

export const esquemaPerfil = z
  .object({
    nombrePlanilla: z
      .string()
      .trim()
      .min(2, 'Ingresá tu nombre tal como figura en la planilla.')
      .max(140),
    aliasPlanilla: z
      .array(z.string().trim().min(1).max(80))
      .max(15, 'Máximo 15 alias.')
      .default([]),
    legajo: z.string().trim().max(40).nullable().optional(),
    cuil: z
      .string()
      .trim()
      .max(20)
      .nullable()
      .optional()
      .refine((v) => validarCuil(v), {
        message: 'CUIL inválido (verificá los 11 dígitos y dígito verificador módulo 11).'
      }),
    codigoPuesto: z.coerce
      .number()
      .int('El código de puesto debe ser un número entero.')
      .positive('Seleccioná un puesto válido.'),
    fechaIngreso: z
      .string()
      .regex(regexFechaISO, 'Usá el formato AAAA-MM-DD.'),
    jornada: z.enum(['completa', 'parcial']),
    obraSocial: z.string().trim().max(120).default('')
  })
  .strict();

export type PerfilInput = z.infer<typeof esquemaPerfil>;
