import { ApiError } from '@/lib/errores';
import { numeroALetrasPesos } from '@/lib/formato';
import { calcularAntiguedad } from './antiguedad';
import type { ParametrosEscala, PuestoEscala } from '@/lib/esquemas/escalas';
import type { ResultadoClasificacionJornada } from './clasificador-jornada';

export const CATEGORIAS_MCDONALDS = [
  {
    codigo: 28,
    nombreCorto: 'Empleado Principiante (Principal)',
    etiqueta: 'Empleado Principal / Principiante',
    descripcion: 'Cód. 28 · Categoría Principal'
  },
  {
    codigo: 29,
    nombreCorto: 'Empleado A',
    etiqueta: 'Empleado A',
    descripcion: 'Cód. 29 · Categoría A'
  },
  {
    codigo: 30,
    nombreCorto: 'Empleado B',
    etiqueta: 'Empleado B',
    descripcion: 'Cód. 30 · Categoría B'
  }
] as const;

export const PARAMETROS_ESCALA_DEFECTO: Omit<
  ParametrosEscala,
  'adicNocturnoHora' | 'adicNocturnoNoRemHora'
> = {
  nocturnoDesde: '21:00',
  nocturnoHasta: '06:00',
  pctRecargoNocturno: 1333,
  pctAntiguedadPorAnio: 100,
  aniosMinimosAntiguedad: 2,
  pctPresentismo: 1400,
  pctRecargoFeriado: 15000,
  pctRecargoHoraAdicional: 5000,
  pctRecargoHoraAdicionalFeriado: 10000,
  pctJubilacion: 1100,
  pctLey19032: 300,
  pctSindical: 300,
  pctObraSocial: 300,
  obraSocialEnQuincena: 'q2'
};

/**
 * Redondeo entero half-up exacto (Regla 6.1.2). Nunca coma flotante para dinero.
 */
export function roundHalfUp(numerador: number, denominador: number): number {
  if (denominador === 0) return 0;
  if (numerador < 0) {
    return -Math.floor((-numerador * 2 + denominador) / (2 * denominador));
  }
  return Math.floor((numerador * 2 + denominador) / (2 * denominador));
}

export interface FilaEscalaDominio {
  orden: number;
  puestos: PuestoEscala[];
  basicoMensual: number;
  noRemMensual: number;
  valorHora: number;
  noRemHora: number;
  baseObraSocialMensual: number;
}

export interface EscalaDominio {
  id: number;
  nombre: string;
  vigenciaDesde: string;
  parametros: ParametrosEscala;
  filas: FilaEscalaDominio[];
}

export interface PerfilLiquidacion {
  nombrePlanilla: string;
  legajo: string | null;
  cuil: string | null;
  codigoPuesto: number;
  fechaIngreso: string;
  jornada: 'completa' | 'parcial';
  obraSocial: string;
}

export interface ConceptoLiquidacion {
  codigo: number;
  descripcion: string;
  tipo: 'remunerativo' | 'no_remunerativo' | 'retencion' | 'redondeo';
  unidades: number | null;
  valorUnitario: number | null;
  porcentajeBp: number | null;
  base: number | null;
  importe: number;
  orden: number;
}

export interface ResultadoLiquidacion {
  periodo: string;
  tipo: 'q1' | 'q2' | 'mensual';
  presentismoModo: 'auto' | 'si' | 'no';
  presentismoAplicado: boolean;
  motivoSinPresentismo: string | null;
  escala: {
    id: number;
    nombre: string;
    vigenciaDesde: string;
  };
  empleado: {
    nombrePlanilla: string;
    legajo: string | null;
    cuil: string | null;
    puesto: { codigo: number; nombre: string };
    fechaIngreso: string;
    antiguedadAnios: number;
    antiguedadPctBp: number;
    jornada: 'completa' | 'parcial';
    obraSocial: string;
  };
  resumenHoras: {
    jornadasTrabajadas: number;
    minutosTotales: number;
    centesimasTotales: number;
    centesimasNocturnas: number;
    centesimasFeriado: number;
    centesimasAdicionales: number;
  };
  baseRemunerativaSinPresentismo: number;
  conceptos: ConceptoLiquidacion[];
  totales: {
    remunerativo: number;
    subtotalNoRemunerativo: number;
    redondeo: number;
    noRemunerativo: number;
    bruto: number;
    retenciones: number;
    neto: number;
    netoEnLetras: string;
  };
}

export function buscarFilaPuesto(
  escala: EscalaDominio,
  codigoPuesto: number
): { fila: FilaEscalaDominio; puesto: PuestoEscala } | null {
  for (const fila of escala.filas) {
    const puesto = fila.puestos.find((p) => Number(p.codigo) === Number(codigoPuesto));
    if (puesto) return { fila, puesto };
  }
  return null;
}

/**
 * Importe estimado de un día para la barra mensual interactiva (Sección 6.4 final).
 * Aplica pasos 1–6, 9 y 10 sin presentismo ni retenciones.
 */
export function calcularImporteEstimadoDia(
  clasificada: Pick<
    ResultadoClasificacionJornada,
    | 'tipo'
    | 'centesimasTotales'
    | 'centesimasNocturnas'
    | 'centesimasFeriado'
    | 'centesimasAdicionales'
    | 'esAdicionalAl100'
  >,
  escala: EscalaDominio | null,
  perfil: Pick<PerfilLiquidacion, 'codigoPuesto' | 'fechaIngreso'> | null,
  periodo: string
): number {
  if (clasificada.tipo !== 'trabajada' || !escala || !perfil) return 0;
  const encontrado = buscarFilaPuesto(escala, perfil.codigoPuesto);
  if (!encontrado) return 0;

  const { fila } = encontrado;
  const p = escala.parametros;
  const ant = calcularAntiguedad(
    perfil.fechaIngreso,
    periodo,
    p.pctAntiguedadPorAnio,
    p.aniosMinimosAntiguedad
  );

  const cod1 = roundHalfUp(clasificada.centesimasTotales * fila.valorHora, 100);
  const cod2 = roundHalfUp(clasificada.centesimasNocturnas * p.adicNocturnoHora, 100);
  const cod32 = roundHalfUp(cod2 * p.pctRecargoNocturno, 10000);
  const cod40 = roundHalfUp(
    clasificada.centesimasFeriado * fila.valorHora * p.pctRecargoFeriado,
    1_000_000
  );
  const pctAdic = clasificada.esAdicionalAl100
    ? p.pctRecargoHoraAdicionalFeriado
    : p.pctRecargoHoraAdicional;
  const cod45 = roundHalfUp(clasificada.centesimasAdicionales * fila.valorHora * pctAdic, 1_000_000);
  const cod95 = roundHalfUp((cod1 + cod2 + cod32 + cod40 + cod45) * ant.porcentajeBp, 10000);
  const cod424 = roundHalfUp(clasificada.centesimasTotales * fila.noRemHora, 100);
  const cod430 = roundHalfUp(clasificada.centesimasNocturnas * p.adicNocturnoNoRemHora, 100);

  return cod1 + cod2 + cod32 + cod40 + cod45 + cod95 + cod424 + cod430;
}

export interface EntradaCalculoLiquidacion {
  periodo: string;
  tipo: 'q1' | 'q2' | 'mensual';
  centesimasTotales: number;
  centesimasNocturnas?: number;
  centesimasFeriado?: number;
  centesimasAdicionales50?: number;
  centesimasAdicionales100?: number;
  jornadasTrabajadas?: number;
  minutosTotales?: number;
  escala: EscalaDominio;
  perfil: PerfilLiquidacion;
  presentismoModo?: 'auto' | 'si' | 'no';
  tieneInasistenciaOIncumplidaMes?: boolean;
  motivoPerdidaPresentismo?: string | null;
  baseRemunerativaQ1ParaPresentismo?: number;
}

/**
 * Función pura única de liquidación salarial CCT N.º 329/2000 (Regla 6.4, Invariante 10.2.2).
 * Verificada al centavo contra los recibos reales de Octubre 2026 ($ 289.219,00 y $ 95.892,00).
 */
export function calcularLiquidacion(entrada: EntradaCalculoLiquidacion): ResultadoLiquidacion {
  const {
    periodo,
    tipo,
    centesimasTotales,
    centesimasNocturnas = 0,
    centesimasFeriado = 0,
    centesimasAdicionales50 = 0,
    centesimasAdicionales100 = 0,
    jornadasTrabajadas = 0,
    minutosTotales = 0,
    escala,
    perfil,
    presentismoModo = 'auto',
    tieneInasistenciaOIncumplidaMes = false,
    motivoPerdidaPresentismo = null,
    baseRemunerativaQ1ParaPresentismo = 0
  } = entrada;

  const encontrado = buscarFilaPuesto(escala, perfil.codigoPuesto);
  if (!encontrado) {
    throw new ApiError(
      422,
      'PUESTO_INEXISTENTE',
      `El código de puesto ${perfil.codigoPuesto} no existe en la escala ${escala.nombre}.`
    );
  }

  const { fila, puesto } = encontrado;
  const p = escala.parametros;
  const ant = calcularAntiguedad(
    perfil.fechaIngreso,
    periodo,
    p.pctAntiguedadPorAnio,
    p.aniosMinimosAntiguedad
  );

  // 1. Cód. 1 — HS BASICAS NORMALES
  const cod1 = roundHalfUp(centesimasTotales * fila.valorHora, 100);
  // 2. Cód. 2 — ADIC. NOCTURNO
  const cod2 = roundHalfUp(centesimasNocturnas * p.adicNocturnoHora, 100);
  // 3. Cód. 32 — RECARGO HRS NOCT
  const cod32 = roundHalfUp(cod2 * p.pctRecargoNocturno, 10000);
  // 4. Cód. 40 — RECARGO FERIADO ART. 63
  const cod40 = roundHalfUp(centesimasFeriado * fila.valorHora * p.pctRecargoFeriado, 1_000_000);
  // 5. Cód. 45 — RECARGO HS ADICIONALES
  const cod45_50 = roundHalfUp(
    centesimasAdicionales50 * fila.valorHora * p.pctRecargoHoraAdicional,
    1_000_000
  );
  const cod45_100 = roundHalfUp(
    centesimasAdicionales100 * fila.valorHora * p.pctRecargoHoraAdicionalFeriado,
    1_000_000
  );
  const cod45 = cod45_50 + cod45_100;

  // 6. Cód. 95 — ADICIONAL ANTIGUEDAD
  const baseAntiguedad = cod1 + cod2 + cod32 + cod40 + cod45;
  const cod95 = roundHalfUp(baseAntiguedad * ant.porcentajeBp, 10000);

  // 7. Cód. 50 — PREMIO CONCURRENCIA ART. 50 (solo q2 y mensual)
  let presentismoAplicado = false;
  let motivoSinPresentismo: string | null = null;
  let basePresentismo = 0;
  let cod50 = 0;

  if (tipo === 'q1') {
    presentismoAplicado = false;
    motivoSinPresentismo = 'El presentismo se liquida al cierre mensual / 2.ª quincena.';
  } else {
    if (presentismoModo === 'no') {
      presentismoAplicado = false;
      motivoSinPresentismo = 'Desactivado manualmente.';
    } else if (presentismoModo === 'si') {
      presentismoAplicado = true;
    } else if (tieneInasistenciaOIncumplidaMes) {
      presentismoAplicado = false;
      motivoSinPresentismo =
        motivoPerdidaPresentismo || 'Se registraron ausencias o jornadas incumplidas en el mes.';
    } else {
      presentismoAplicado = true;
    }

    if (presentismoAplicado) {
      const baseActual = cod1 + cod2 + cod32 + cod40 + cod45 + cod95;
      basePresentismo = tipo === 'q2' ? baseActual + baseRemunerativaQ1ParaPresentismo : baseActual;
      cod50 = roundHalfUp(basePresentismo * p.pctPresentismo, 10000);
    }
  }

  // 8. Total remunerativo
  const totalRemunerativo = cod1 + cod2 + cod32 + cod40 + cod45 + cod95 + cod50;

  // 9. Cód. 424 — ASIGNACION EXTRA NO REM
  const cod424 = roundHalfUp(centesimasTotales * fila.noRemHora, 100);
  // 10. Cód. 430 — AD. HS NOCT. NO REM
  const cod430 = roundHalfUp(centesimasNocturnas * p.adicNocturnoNoRemHora, 100);
  // 11. Subtotal no remunerativo y base sindical
  const subtotalNoRemunerativo = cod424 + cod430;
  const baseSindical = totalRemunerativo + subtotalNoRemunerativo;

  // 12. Retenciones
  const cod200 = roundHalfUp(totalRemunerativo * p.pctJubilacion, 10000);
  const cod201 = roundHalfUp(totalRemunerativo * p.pctLey19032, 10000);
  const cod203 = roundHalfUp(baseSindical * p.pctSindical, 10000);

  // 13. Cód. 210 — OBRA SOCIAL (Art. 92 ter LCT — base jornada completa)
  const aplicaObraSocial = tipo === 'mensual' || tipo === (p.obraSocialEnQuincena || 'q2');
  const baseObraSocial = fila.baseObraSocialMensual || fila.basicoMensual;
  const cod210 = aplicaObraSocial ? roundHalfUp(baseObraSocial * p.pctObraSocial, 10000) : 0;

  const totalRetenciones = cod200 + cod201 + cod203 + cod210;

  // 14. Redondeo al peso entero superior
  const netoSinRedondeo = baseSindical - totalRetenciones;
  const mod100 = ((netoSinRedondeo % 100) + 100) % 100;
  const cod999 = (100 - mod100) % 100;

  const totalNoRemunerativo = subtotalNoRemunerativo + cod999;
  const totalBruto = totalRemunerativo + totalNoRemunerativo;
  const neto = netoSinRedondeo + cod999;

  const conceptos: ConceptoLiquidacion[] = [
    {
      codigo: 1,
      descripcion: 'HS BASICAS NORMALES',
      tipo: 'remunerativo',
      unidades: centesimasTotales,
      valorUnitario: fila.valorHora,
      porcentajeBp: null,
      base: null,
      importe: cod1,
      orden: 1
    },
    {
      codigo: 2,
      descripcion: 'ADIC. NOCTURNO',
      tipo: 'remunerativo',
      unidades: centesimasNocturnas,
      valorUnitario: p.adicNocturnoHora,
      porcentajeBp: null,
      base: null,
      importe: cod2,
      orden: 2
    },
    {
      codigo: 32,
      descripcion: 'RECARGO HRS NOCT',
      tipo: 'remunerativo',
      unidades: null,
      valorUnitario: null,
      porcentajeBp: p.pctRecargoNocturno,
      base: cod2,
      importe: cod32,
      orden: 3
    },
    {
      codigo: 40,
      descripcion: 'RECARGO FERIADO ART. 63',
      tipo: 'remunerativo',
      unidades: centesimasFeriado,
      valorUnitario: fila.valorHora,
      porcentajeBp: p.pctRecargoFeriado,
      base: null,
      importe: cod40,
      orden: 4
    },
    {
      codigo: 45,
      descripcion: 'RECARGO HS ADICIONALES',
      tipo: 'remunerativo',
      unidades: centesimasAdicionales50 + centesimasAdicionales100,
      valorUnitario: fila.valorHora,
      porcentajeBp:
        centesimasAdicionales100 > 0
          ? p.pctRecargoHoraAdicionalFeriado
          : p.pctRecargoHoraAdicional,
      base: null,
      importe: cod45,
      orden: 5
    },
    {
      codigo: 95,
      descripcion: 'ADICIONAL ANTIGUEDAD',
      tipo: 'remunerativo',
      unidades: null,
      valorUnitario: null,
      porcentajeBp: ant.porcentajeBp,
      base: baseAntiguedad,
      importe: cod95,
      orden: 6
    },
    {
      codigo: 50,
      descripcion: 'PREMIO CONCURRENCIA ART. 50',
      tipo: 'remunerativo',
      unidades: null,
      valorUnitario: null,
      porcentajeBp: p.pctPresentismo,
      base: basePresentismo,
      importe: cod50,
      orden: 7
    },
    {
      codigo: 424,
      descripcion: 'ASIGNACION EXTRA NO REM',
      tipo: 'no_remunerativo',
      unidades: centesimasTotales,
      valorUnitario: fila.noRemHora,
      porcentajeBp: null,
      base: null,
      importe: cod424,
      orden: 8
    },
    {
      codigo: 430,
      descripcion: 'AD. HS NOCT. NO REM',
      tipo: 'no_remunerativo',
      unidades: centesimasNocturnas,
      valorUnitario: p.adicNocturnoNoRemHora,
      porcentajeBp: null,
      base: null,
      importe: cod430,
      orden: 9
    },
    {
      codigo: 200,
      descripcion: 'JUBILACION',
      tipo: 'retencion',
      unidades: null,
      valorUnitario: null,
      porcentajeBp: p.pctJubilacion,
      base: totalRemunerativo,
      importe: cod200,
      orden: 10
    },
    {
      codigo: 201,
      descripcion: 'LEY 19.032',
      tipo: 'retencion',
      unidades: null,
      valorUnitario: null,
      porcentajeBp: p.pctLey19032,
      base: totalRemunerativo,
      importe: cod201,
      orden: 11
    },
    {
      codigo: 203,
      descripcion: 'APORTE SINDICAL',
      tipo: 'retencion',
      unidades: null,
      valorUnitario: null,
      porcentajeBp: p.pctSindical,
      base: baseSindical,
      importe: cod203,
      orden: 12
    },
    {
      codigo: 210,
      descripcion:
        perfil.jornada === 'parcial'
          ? 'OBRA SOCIAL (Art. 92 ter — jornada completa)'
          : 'OBRA SOCIAL',
      tipo: 'retencion',
      unidades: null,
      valorUnitario: null,
      porcentajeBp: p.pctObraSocial,
      base: baseObraSocial,
      importe: cod210,
      orden: 13
    },
    {
      codigo: 999,
      descripcion: 'Redondeo',
      tipo: 'redondeo',
      unidades: null,
      valorUnitario: null,
      porcentajeBp: null,
      base: null,
      importe: cod999,
      orden: 14
    }
  ];

  return {
    periodo,
    tipo,
    presentismoModo,
    presentismoAplicado,
    motivoSinPresentismo,
    escala: {
      id: escala.id,
      nombre: escala.nombre,
      vigenciaDesde: escala.vigenciaDesde
    },
    empleado: {
      nombrePlanilla: perfil.nombrePlanilla,
      legajo: perfil.legajo,
      cuil: perfil.cuil,
      puesto: { codigo: puesto.codigo, nombre: puesto.nombre },
      fechaIngreso: perfil.fechaIngreso,
      antiguedadAnios: ant.aniosCumplidos,
      antiguedadPctBp: ant.porcentajeBp,
      jornada: perfil.jornada,
      obraSocial: perfil.obraSocial
    },
    resumenHoras: {
      jornadasTrabajadas,
      minutosTotales,
      centesimasTotales,
      centesimasNocturnas,
      centesimasFeriado,
      centesimasAdicionales: centesimasAdicionales50 + centesimasAdicionales100
    },
    baseRemunerativaSinPresentismo: cod1 + cod2 + cod32 + cod40 + cod45 + cod95,
    conceptos,
    totales: {
      remunerativo: totalRemunerativo,
      subtotalNoRemunerativo,
      redondeo: cod999,
      noRemunerativo: totalNoRemunerativo,
      bruto: totalBruto,
      retenciones: totalRetenciones,
      neto,
      netoEnLetras: numeroALetrasPesos(neto)
    }
  };
}
