import { z } from 'zod';

const regexHora = /^([01]\d|2[0-3]):[0-5]\d$/;
const regexPeriodo = /^\d{4}-(0[1-9]|1[0-2])$/;

export const esquemaParametrosEscala = z
  .object({
    adicNocturnoHora: z.number().int().min(0),
    adicNocturnoNoRemHora: z.number().int().min(0),
    nocturnoDesde: z.string().regex(regexHora).default('21:00'),
    nocturnoHasta: z.string().regex(regexHora).default('06:00'),
    pctRecargoNocturno: z.number().int().min(0).max(50000).default(1333),
    pctAntiguedadPorAnio: z.number().int().min(0).max(10000).default(100),
    aniosMinimosAntiguedad: z.number().int().min(0).max(50).default(2),
    pctPresentismo: z.number().int().min(0).max(10000).default(1400),
    pctRecargoFeriado: z.number().int().min(0).max(50000).default(15000),
    pctRecargoHoraAdicional: z.number().int().min(0).max(50000).default(5000),
    pctRecargoHoraAdicionalFeriado: z.number().int().min(0).max(50000).default(10000),
    pctJubilacion: z.number().int().min(0).max(10000).default(1100),
    pctLey19032: z.number().int().min(0).max(10000).default(300),
    pctSindical: z.number().int().min(0).max(10000).default(300),
    pctObraSocial: z.number().int().min(0).max(10000).default(300),
    obraSocialEnQuincena: z.enum(['q1', 'q2']).default('q2')
  })
  .strict();

export const esquemaPuesto = z
  .object({
    codigo: z.number().int().positive(),
    nombre: z.string().trim().min(1).max(120)
  })
  .strict();

export const esquemaFilaEscala = z
  .object({
    orden: z.number().int().positive(),
    puestos: z.array(esquemaPuesto).min(1, 'Cada fila debe tener al menos un puesto.'),
    basicoMensual: z.number().int().positive('El básico mensual debe ser mayor a 0.'),
    noRemMensual: z.number().int().min(0),
    valorHora: z.number().int().positive('El valor hora debe ser mayor a 0.'),
    noRemHora: z.number().int().min(0),
    baseObraSocialMensual: z.number().int().positive().optional()
  })
  .strict();

export const esquemaCrearEscala = z
  .object({
    nombre: z.string().trim().min(3, 'Ingresá un nombre para la escala.').max(160),
    convenio: z.string().trim().min(2).max(40).default('329/2000'),
    rama: z.string().trim().min(2).max(80).default('Servicios Rápidos'),
    vigenciaDesde: z.string().regex(regexPeriodo, 'Usá el formato AAAA-MM.'),
    parcial: z.boolean().optional().default(false),
    parametros: esquemaParametrosEscala,
    filas: z.array(esquemaFilaEscala).min(1, 'Debe haber al menos una fila en la escala.')
  })
  .strict();

export const esquemaEditarEscala = z
  .object({
    nombre: z.string().trim().min(3).max(160).optional(),
    vigenciaDesde: z.string().regex(regexPeriodo, 'Usá el formato AAAA-MM.').optional(),
    parcial: z.boolean().optional(),
    activa: z.boolean().optional(),
    parametros: esquemaParametrosEscala.optional(),
    filas: z.array(esquemaFilaEscala).min(1).optional()
  })
  .strict();

export type ParametrosEscala = z.infer<typeof esquemaParametrosEscala>;
export type PuestoEscala = z.infer<typeof esquemaPuesto>;
export type FilaEscalaInput = z.infer<typeof esquemaFilaEscala>;
export type CrearEscalaInput = z.infer<typeof esquemaCrearEscala>;
export type EditarEscalaInput = z.infer<typeof esquemaEditarEscala>;
