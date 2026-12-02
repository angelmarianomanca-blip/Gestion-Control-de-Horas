import { describe, it, expect } from 'vitest';
import {
  calcularFranjaRealConExtras,
  clasificarJornada
} from '@/lib/dominio/clasificador-jornada';
import { calcularDiaDelGremio, type FeriadoDominio } from '@/lib/dominio/feriados-reglas';

const FERIADOS_TEST: FeriadoDominio[] = [
  {
    id: 1,
    fecha: '2026-12-25',
    nombre: 'Navidad',
    tipo: 'nacional',
    aplicaRecargo: true,
    activo: true
  },
  {
    id: 2,
    fecha: '2026-11-23',
    nombre: 'Día de la Soberanía Nacional',
    tipo: 'nacional',
    aplicaRecargo: true,
    activo: true
  }
];

describe('Clasificador de jornadas y feriados (Sección 12.2)', () => {
  it('Turno diurno puro 09:00–17:00', () => {
    const r = clasificarJornada(
      { fecha: '2026-11-03', tipo: 'trabajada', inicio: '09:00', fin: '17:00' },
      FERIADOS_TEST
    );
    expect(r.minutosTotales).toBe(480);
    expect(r.minutosNocturnos).toBe(0);
    expect(r.minutosFeriado).toBe(0);
    expect(r.cruzaMedianoche).toBe(false);
  });

  it('Turno mixto post-21:00 (16:00–23:30 → 450 totales, 150 nocturnos)', () => {
    const r = clasificarJornada(
      { fecha: '2026-11-03', tipo: 'trabajada', inicio: '16:00', fin: '23:30' },
      FERIADOS_TEST
    );
    expect(r.minutosTotales).toBe(450);
    expect(r.minutosNocturnos).toBe(150);
  });

  it('Cruce de medianoche (18:00–02:00 → 480 totales, 300 nocturnos)', () => {
    const r = clasificarJornada(
      { fecha: '2026-11-03', tipo: 'trabajada', inicio: '18:00', fin: '02:00' },
      FERIADOS_TEST
    );
    expect(r.cruzaMedianoche).toBe(true);
    expect(r.minutosTotales).toBe(480);
    expect(r.minutosNocturnos).toBe(300);
  });

  it('Turno madrugada (04:00–12:00 → 480 totales, 120 nocturnos)', () => {
    const r = clasificarJornada(
      { fecha: '2026-11-03', tipo: 'trabajada', inicio: '04:00', fin: '12:00' },
      FERIADOS_TEST
    );
    expect(r.minutosTotales).toBe(480);
    expect(r.minutosNocturnos).toBe(120);
  });

  it('Cruce de medianoche entrando (24/12) vs. saliendo (25/12) de un feriado', () => {
    const entrando = clasificarJornada(
      { fecha: '2026-12-24', tipo: 'trabajada', inicio: '20:00', fin: '02:00' },
      FERIADOS_TEST
    );
    expect(entrando.minutosFeriado).toBe(120); // 00:00 a 02:00 del 25/12

    const saliendo = clasificarJornada(
      { fecha: '2026-12-25', tipo: 'trabajada', inicio: '20:00', fin: '02:00' },
      FERIADOS_TEST
    );
    expect(saliendo.minutosFeriado).toBe(240); // 20:00 a 00:00 del 25/12
  });

  it('Día del Gremio (Art. 62): miércoles permanece 12/01; vie/sáb/dom traslada al lunes', () => {
    expect(calcularDiaDelGremio(2028).fecha).toBe('2028-01-12'); // miércoles
    expect(calcularDiaDelGremio(2029).fecha).toBe('2029-01-15'); // 12/01 viernes -> lunes 15
    expect(calcularDiaDelGremio(2030).fecha).toBe('2030-01-14'); // 12/01 sábado -> lunes 14
    expect(calcularDiaDelGremio(2031).fecha).toBe('2031-01-13'); // 12/01 domingo -> lunes 13
  });

  it('Jornada incumplida y horas adicionales (entrar antes + quedarse después + gerente)', () => {
    const inc = clasificarJornada(
      {
        fecha: '2026-11-04',
        tipo: 'trabajada',
        inicio: '16:00',
        fin: '22:00',
        programadoInicio: '16:00',
        programadoFin: '23:00'
      },
      FERIADOS_TEST
    );
    expect(inc.incumplida).toBe(true);
    expect(inc.minutosAdicionales).toBe(0);

    const real = calcularFranjaRealConExtras('16:00', '23:00', 30, 45);
    expect(real).toEqual({ inicio: '15:30', fin: '23:45' });

    const conExtras = clasificarJornada(
      {
        fecha: '2026-11-04',
        tipo: 'trabajada',
        inicio: real.inicio,
        fin: real.fin,
        programadoInicio: '16:00',
        programadoFin: '23:00',
        extrasAntesMin: 30,
        extrasDespuesMin: 45,
        gerenteAutoriza: 'Marcos Díaz'
      },
      FERIADOS_TEST
    );
    expect(conExtras.incumplida).toBe(false);
    expect(conExtras.minutosTotales).toBe(495);
    expect(conExtras.minutosNocturnos).toBe(165);
    expect(conExtras.minutosAdicionales).toBe(75);
    expect(conExtras.gerenteAutoriza).toBe('Marcos Díaz');
  });
});
