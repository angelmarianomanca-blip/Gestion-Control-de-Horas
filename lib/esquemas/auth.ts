import { z } from 'zod';

export const esquemaLogin = z
  .object({
    email: z.string().trim().email('Ingresá un email válido.'),
    password: z.string().min(1, 'Ingresá tu contraseña.')
  })
  .strict();

export const esquemaCambiarPassword = z
  .object({
    actual: z.string().min(1, 'Ingresá tu contraseña actual.'),
    nueva: z.string().min(8, 'La nueva contraseña debe tener al menos 8 caracteres.')
  })
  .strict();

export const esquemaCrearUsuario = z
  .object({
    nombre: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres.').max(120),
    email: z.string().trim().email('Ingresá un email válido.').max(160),
    password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.').max(128),
    rol: z.enum(['admin', 'trabajador']).default('trabajador'),
    activo: z.boolean().optional().default(true)
  })
  .strict();

export const esquemaEditarUsuario = z
  .object({
    nombre: z.string().trim().min(2, 'Mínimo 2 caracteres.').max(120).optional(),
    email: z.string().trim().email('Ingresá un email válido.').max(160).optional(),
    rol: z.enum(['admin', 'trabajador']).optional(),
    activo: z.boolean().optional()
  })
  .strict();

export const esquemaRegistro = z
  .object({
    nombre: z.string().trim().min(2, 'Ingresá tu nombre completo.').max(120),
    email: z.string().trim().email('Ingresá un email válido.').max(160),
    password: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres.')
      .max(128),
    codigoPuesto: z
      .number()
      .int()
      .refine((v) => v === 28 || v === 29 || v === 30, 'Elegí una categoría de McDonald\'s válida.')
      .default(29),
    fechaIngreso: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ingresá tu fecha de ingreso.')
      .default('2026-01-01')
  })
  .strict();

export const esquemaRecuperarPassword = z
  .object({
    email: z.string().trim().email('Ingresá un email válido.').max(160),
    verificacion: z
      .string()
      .trim()
      .min(2, 'Ingresá tu nombre o fecha de ingreso (AAAA-MM-DD) para verificar tu identidad.')
      .max(120),
    nuevaPassword: z
      .string()
      .min(8, 'La nueva contraseña debe tener al menos 8 caracteres.')
      .max(128)
  })
  .strict();

export type LoginInput = z.infer<typeof esquemaLogin>;
export type CambiarPasswordInput = z.infer<typeof esquemaCambiarPassword>;
export type CrearUsuarioInput = z.infer<typeof esquemaCrearUsuario>;
export type EditarUsuarioInput = z.infer<typeof esquemaEditarUsuario>;
export type RegistroInput = z.infer<typeof esquemaRegistro>;
export type RecuperarPasswordInput = z.infer<typeof esquemaRecuperarPassword>;
