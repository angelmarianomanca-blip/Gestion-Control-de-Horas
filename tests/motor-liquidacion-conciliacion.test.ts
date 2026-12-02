import { describe, it, expect } from 'vitest';
import {
  calcularLiquidacion,
  PARAMETROS_ESCALA_DEFECTO,
  type EscalaDominio,
  type PerfilLiquidacion
} from '@/lib/dominio/motor-liquidacion';
import { FILAS_NOVIEMBRE_2026, FILAS_OCTUBRE_2026 } from '@/scripts/seed';

const ESCALA_OCTUBRE_2026: EscalaDominio = {
  id: 1,
  nombre: 'Escala Octubre 2026 — Servicios Rápidos',
  vigenciaDesde: '2026-10',
  parametros: {
    ...PARAMETROS_ESCALA_DEFECTO,
    adicNocturnoHora: 68560,
    adicNocturnoNoRemHora: 5073
  },
  filas: FILAS_OCTUBRE_2026
};

const ESCALA_NOVIEMBRE_2026: EscalaDominio = {
  id: 2,
  nombre: 'Escala Oficial Noviembre 2026 — Servicios Rápidos',
  vigenciaDesde: '2026-11',
  parametros: {
    ...PARAMETROS_ESCALA_DEFECTO,
    adicNocturnoHora: 73633,
    adicNocturnoNoRemHora: 1620
  },
  filas: FILAS_NOVIEMBRE_2026
};

const PERFIL_EMPLEADO_B: PerfilLiquidacion = {
  nombrePlanilla: 'DEMO, TRABAJADOR',
  legajo: '1988',
  cuil: null,
  codigoPuesto: 30,
  fechaIngreso: '2022-02-01',
  jornada: 'parcial',
  obraSocial: 'OS PERSONAL MOSAISTA'
};

describe('Suite de conciliación salarial CCT N.º 329/2000 (Sección 12.2)', () => {
  it('Caso 1 — Recibo real 1.ª Quincena Octubre 2026: exacto al centavo ($ 289.219,00)', () => {
    const res = calcularLiquidacion({
      periodo: '2026-10',
      tipo: 'q1',
      centesimasTotales: 4781,
      centesimasNocturnas: 167,
      escala: ESCALA_OCTUBRE_2026,
      perfil: PERFIL_EMPLEADO_B,
      presentismoModo: 'auto'
    });

    const porCodigo = (cod: number) => res.conceptos.find((c) => c.codigo === cod)?.importe ?? 0;

    expect(porCodigo(1)).toBe(30804557);
    expect(porCodigo(2)).toBe(114495);
    expect(porCodigo(32)).toBe(15262);
    expect(porCodigo(95)).toBe(1237373);
    expect(res.totales.remunerativo).toBe(32171687);

    expect(porCodigo(424)).toBe(2279533);
    expect(porCodigo(430)).toBe(8472);

    expect(porCodigo(200)).toBe(3538886);
    expect(porCodigo(201)).toBe(965151);
    expect(porCodigo(203)).toBe(1033791);
    expect(porCodigo(210)).toBe(0);
    expect(res.totales.retenciones).toBe(5537828);

    expect(porCodigo(999)).toBe(36);
    expect(res.totales.noRemunerativo).toBe(2288041);
    expect(res.totales.bruto).toBe(34459728);
    expect(res.totales.neto).toBe(28921900);
  });

  it('Caso 2 — Recibo real 2.ª Quincena Octubre 2026: exacto al centavo ($ 95.892,00)', () => {
    const res = calcularLiquidacion({
      periodo: '2026-10',
      tipo: 'q2',
      centesimasTotales: 2244,
      centesimasNocturnas: 20,
      escala: ESCALA_OCTUBRE_2026,
      perfil: PERFIL_EMPLEADO_B,
      presentismoModo: 'no',
      tieneInasistenciaOIncumplidaMes: true
    });

    const porCodigo = (cod: number) => res.conceptos.find((c) => c.codigo === cod)?.importe ?? 0;

    expect(porCodigo(1)).toBe(14458361);
    expect(porCodigo(2)).toBe(13712);
    expect(porCodigo(32)).toBe(1828);
    expect(porCodigo(95)).toBe(578956);
    expect(res.totales.remunerativo).toBe(15052857);

    expect(porCodigo(424)).toBe(1069917);
    expect(porCodigo(430)).toBe(1015);

    expect(porCodigo(200)).toBe(1655814);
    expect(porCodigo(201)).toBe(451586);
    expect(porCodigo(203)).toBe(483714);
    expect(porCodigo(210)).toBe(3943497);
    expect(res.totales.retenciones).toBe(6534611);

    expect(porCodigo(999)).toBe(22);
    expect(res.totales.noRemunerativo).toBe(1070954);
    expect(res.totales.bruto).toBe(16123811);
    expect(res.totales.neto).toBe(9589200);
  });

  it('Caso 3 — Escala Noviembre 2026 con feriado nacional (+150% Art. 63) y adicionales 50%/100%', () => {
    const res = calcularLiquidacion({
      periodo: '2026-11',
      tipo: 'q1',
      centesimasTotales: 1600,
      centesimasFeriado: 800,
      centesimasAdicionales50: 200,
      centesimasAdicionales100: 100,
      escala: ESCALA_NOVIEMBRE_2026,
      perfil: PERFIL_EMPLEADO_B
    });

    const cod40 = res.conceptos.find((c) => c.codigo === 40)!.importe;
    const cod45 = res.conceptos.find((c) => c.codigo === 45)!.importe;
    // 8,00 hs * $ 6.919,91 * 150% = $ 83.038,92
    expect(cod40).toBe(8303892);
    // 2,00 hs * 50% + 1,00 hs * 100% = 2,00 * $ 6.919,91 = $ 13.839,82
    expect(cod45).toBe(1383982);
    expect(res.totales.neto % 100).toBe(0);
  });

  it('Caso 4 — Presentismo automático del 14% (Art. 50) sumando base q1 + q2 con asistencia perfecta', () => {
    const q1 = calcularLiquidacion({
      periodo: '2026-11',
      tipo: 'q1',
      centesimasTotales: 4000,
      escala: ESCALA_NOVIEMBRE_2026,
      perfil: PERFIL_EMPLEADO_B
    });

    const q2 = calcularLiquidacion({
      periodo: '2026-11',
      tipo: 'q2',
      centesimasTotales: 3500,
      escala: ESCALA_NOVIEMBRE_2026,
      perfil: PERFIL_EMPLEADO_B,
      presentismoModo: 'auto',
      tieneInasistenciaOIncumplidaMes: false,
      baseRemunerativaQ1ParaPresentismo: q1.baseRemunerativaSinPresentismo
    });

    const cod50 = q2.conceptos.find((c) => c.codigo === 50)!;
    expect(q2.presentismoAplicado).toBe(true);
    expect(cod50.base).toBe(q1.baseRemunerativaSinPresentismo + q2.baseRemunerativaSinPresentismo);
    expect(cod50.importe).toBeGreaterThan(0);
  });

  it('Caso 5 — Pérdida de presentismo ante ausencia vs. conservación con licencia anual', () => {
    const perdida = calcularLiquidacion({
      periodo: '2026-11',
      tipo: 'q2',
      centesimasTotales: 3000,
      escala: ESCALA_NOVIEMBRE_2026,
      perfil: PERFIL_EMPLEADO_B,
      presentismoModo: 'auto',
      tieneInasistenciaOIncumplidaMes: true,
      motivoPerdidaPresentismo: 'Ausencia injustificada.'
    });
    expect(perdida.presentismoAplicado).toBe(false);
    expect(perdida.conceptos.find((c) => c.codigo === 50)!.importe).toBe(0);

    const conservada = calcularLiquidacion({
      periodo: '2026-11',
      tipo: 'q2',
      centesimasTotales: 3000,
      escala: ESCALA_NOVIEMBRE_2026,
      perfil: PERFIL_EMPLEADO_B,
      presentismoModo: 'auto',
      tieneInasistenciaOIncumplidaMes: false
    });
    expect(conservada.presentismoAplicado).toBe(true);
    expect(conservada.conceptos.find((c) => c.codigo === 50)!.importe).toBeGreaterThan(0);
  });

  it('Caso 6 — Salto de antigüedad de 4% (2026-11) a 5% (2027-02) para ingreso 2022-02-01', () => {
    const nov26 = calcularLiquidacion({
      periodo: '2026-11',
      tipo: 'q1',
      centesimasTotales: 4000,
      escala: ESCALA_NOVIEMBRE_2026,
      perfil: PERFIL_EMPLEADO_B
    });
    const feb27 = calcularLiquidacion({
      periodo: '2027-02',
      tipo: 'q1',
      centesimasTotales: 4000,
      escala: ESCALA_NOVIEMBRE_2026,
      perfil: PERFIL_EMPLEADO_B
    });

    expect(nov26.empleado.antiguedadAnios).toBe(4);
    expect(nov26.empleado.antiguedadPctBp).toBe(400);
    expect(feb27.empleado.antiguedadAnios).toBe(5);
    expect(feb27.empleado.antiguedadPctBp).toBe(500);
    expect(feb27.totales.neto).toBeGreaterThan(nov26.totales.neto);
  });
});
