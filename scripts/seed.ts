import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { obtenerDb } from '../lib/db';
import { ejecutarMigraciones } from '../lib/db/migraciones';
import { feriados, jornadas, liquidaciones, usuarios, versionesEscala } from '../lib/db/schema';
import { PARAMETROS_ESCALA_DEFECTO } from '../lib/dominio/motor-liquidacion';
import type { UsuarioSesion } from '../lib/http/sesion';
import { crearEscala } from '../lib/servicios/escalas';
import { crearFeriado } from '../lib/servicios/feriados';
import { crearJornada } from '../lib/servicios/jornadas';
import { cerrarLiquidacion, crearLiquidacion } from '../lib/servicios/liquidaciones';
import { guardarPerfil } from '../lib/servicios/perfiles';

/**
 * Escala Oficial Noviembre 2026 (CCT N.º 329/2000 — Rama Servicios Rápidos), Sección 12.3.
 */
export const FILAS_NOVIEMBRE_2026 = [
  { orden: 1, puestos: [{ codigo: 1, nombre: 'Maestro Pastelero' }, { codigo: 6, nombre: 'Maestro Heladero' }, { codigo: 11, nombre: 'Cocinero' }, { codigo: 7, nombre: 'Maestro Pizzero' }], basicoMensual: 200123300, noRemMensual: 4402700, valorHora: 1053782, noRemHora: 23183 },
  { orden: 2, puestos: [{ codigo: 26, nombre: 'Encargado' }], basicoMensual: 178449200, noRemMensual: 3925900, valorHora: 939397, noRemHora: 20667 },
  { orden: 3, puestos: [{ codigo: 32, nombre: 'Líder B' }], basicoMensual: 173973400, noRemMensual: 3827400, valorHora: 915664, noRemHora: 20145 },
  { orden: 4, puestos: [{ codigo: 14, nombre: 'Dependiente de Salón' }], basicoMensual: 170663200, noRemMensual: 3754600, valorHora: 898026, noRemHora: 19757 },
  { orden: 5, puestos: [{ codigo: 5, nombre: 'Maestro Facturero' }, { codigo: 2, nombre: 'Oficial Pastelero' }, { codigo: 8, nombre: 'Rotisero Fiambrero' }], basicoMensual: 160929400, noRemMensual: 3540400, valorHora: 846802, noRemHora: 18630 },
  { orden: 6, puestos: [{ codigo: 31, nombre: 'Líder A' }], basicoMensual: 149744700, noRemMensual: 3294400, valorHora: 788143, noRemHora: 17339 },
  { orden: 7, puestos: [{ codigo: 24, nombre: 'Oficial de Mantenimiento' }, { codigo: 33, nombre: 'Líder de Mantenimiento' }, { codigo: 12, nombre: 'Minutero' }, { codigo: 13, nombre: 'Parrillero' }], basicoMensual: 140806000, noRemMensual: 3097700, valorHora: 741081, noRemHora: 16304 },
  { orden: 8, puestos: [{ codigo: 16, nombre: 'Cajero' }, { codigo: 4, nombre: 'Postrero' }], basicoMensual: 139017200, noRemMensual: 3058400, valorHora: 731291, noRemHora: 16088 },
  { orden: 9, puestos: [{ codigo: 10, nombre: 'Sandwichero' }, { codigo: 22, nombre: 'Empleado Administrativo' }, { codigo: 15, nombre: 'Dependiente de Mostrador' }], basicoMensual: 133836100, noRemMensual: 2944400, valorHora: 704481, noRemHora: 15499 },
  { orden: 10, puestos: [{ codigo: 25, nombre: 'Ayudante de Mantenimiento' }, { codigo: 9, nombre: 'Empanadero' }], basicoMensual: 133723700, noRemMensual: 2941900, valorHora: 704390, noRemHora: 15497 },
  { orden: 11, puestos: [{ codigo: 30, nombre: 'Empleado B' }], basicoMensual: 131449900, noRemMensual: 2891900, valorHora: 691991, noRemHora: 15224 },
  { orden: 12, puestos: [{ codigo: 3, nombre: 'Ayudante Pastelero' }, { codigo: 18, nombre: 'Dependiente Helados' }, { codigo: 19, nombre: 'Cafetero' }, { codigo: 23, nombre: 'Auxiliar Administrativo' }], basicoMensual: 128399100, noRemMensual: 2824800, valorHora: 675846, noRemHora: 14869 },
  { orden: 13, puestos: [{ codigo: 29, nombre: 'Empleado A' }], basicoMensual: 126229200, noRemMensual: 2777000, valorHora: 664348, noRemHora: 14616 },
  { orden: 14, puestos: [{ codigo: 20, nombre: 'Sereno' }, { codigo: 17, nombre: 'Lavacopas' }, { codigo: 21, nombre: 'Peón Limpieza, Carga y Descarga' }], basicoMensual: 124961700, noRemMensual: 2749200, valorHora: 658119, noRemHora: 14479 },
  { orden: 15, puestos: [{ codigo: 28, nombre: 'Empleado Principiante' }], basicoMensual: 119044000, noRemMensual: 2619000, valorHora: 626816, noRemHora: 13790 },
  { orden: 16, puestos: [{ codigo: 27, nombre: 'Aprendiz Menor de Dieciocho Años' }], basicoMensual: 107081300, noRemMensual: 2355800, valorHora: 563750, noRemHora: 12403 }
].map((f) => ({ ...f, baseObraSocialMensual: f.basicoMensual }));

const RATIO_OCT_BASICO = 122389200 / 131449900;
const RATIO_OCT_NOREM = 9060700 / 122389200;

export const FILAS_OCTUBRE_2026 = FILAS_NOVIEMBRE_2026.map((f) => {
  if (f.puestos.some((p) => p.codigo === 30)) {
    return {
      orden: f.orden,
      puestos: f.puestos,
      basicoMensual: 122389200,
      noRemMensual: 9060700,
      valorHora: 644312,
      noRemHora: 47679,
      baseObraSocialMensual: 131449900
    };
  }
  const basicoMensual = Math.round((f.basicoMensual * RATIO_OCT_BASICO) / 100) * 100;
  const noRemMensual = Math.round((basicoMensual * RATIO_OCT_NOREM) / 100) * 100;
  return {
    orden: f.orden,
    puestos: f.puestos,
    basicoMensual,
    noRemMensual,
    valorHora: Math.round(basicoMensual / 190),
    noRemHora: Math.round(noRemMensual / 190),
    baseObraSocialMensual: f.basicoMensual
  };
});

const FERIADOS_ARGENTINA = [
  // 2026
  { fecha: '2026-01-01', nombre: 'Año Nuevo', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2026-01-12', nombre: 'Día del Gremio Pasteleros (Art. 62)', tipo: 'gremio' as const, aplicaRecargo: true },
  { fecha: '2026-02-16', nombre: 'Carnaval (Lunes)', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2026-02-17', nombre: 'Carnaval (Martes)', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2026-03-24', nombre: 'Día Nacional de la Memoria por la Verdad y la Justicia', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2026-04-02', nombre: 'Día del Veterano y de los Caídos en la Guerra de Malvinas', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2026-04-03', nombre: 'Viernes Santo', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2026-05-01', nombre: 'Día del Trabajador', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2026-05-25', nombre: 'Día de la Revolución de Mayo', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2026-06-15', nombre: 'Paso a la Inmortalidad del Gral. Martín Miguel de Güemes', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2026-06-20', nombre: 'Paso a la Inmortalidad del Gral. Manuel Belgrano', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2026-07-09', nombre: 'Día de la Independencia', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2026-08-17', nombre: 'Paso a la Inmortalidad del Gral. José de San Martín', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2026-10-12', nombre: 'Día del Respeto a la Diversidad Cultural', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2026-11-23', nombre: 'Día de la Soberanía Nacional', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2026-12-08', nombre: 'Inmaculada Concepción de María', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2026-12-25', nombre: 'Navidad', tipo: 'nacional' as const, aplicaRecargo: true },
  // 2027
  { fecha: '2027-01-01', nombre: 'Año Nuevo', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2027-02-08', nombre: 'Carnaval (Lunes)', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2027-02-09', nombre: 'Carnaval (Martes)', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2027-03-24', nombre: 'Día Nacional de la Memoria por la Verdad y la Justicia', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2027-03-26', nombre: 'Viernes Santo', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2027-04-02', nombre: 'Día del Veterano y de los Caídos en la Guerra de Malvinas', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2027-05-01', nombre: 'Día del Trabajador', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2027-05-25', nombre: 'Día de la Revolución de Mayo', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2027-06-20', nombre: 'Paso a la Inmortalidad del Gral. Manuel Belgrano', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2027-07-09', nombre: 'Día de la Independencia', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2027-08-16', nombre: 'Paso a la Inmortalidad del Gral. José de San Martín', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2027-10-11', nombre: 'Día del Respeto a la Diversidad Cultural', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2027-11-22', nombre: 'Día de la Soberanía Nacional', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2027-12-08', nombre: 'Inmaculada Concepción de María', tipo: 'nacional' as const, aplicaRecargo: true },
  { fecha: '2027-12-25', nombre: 'Navidad', tipo: 'nacional' as const, aplicaRecargo: true }
];

/**
 * Implementa Sección 10.7 y 12.3: Seed idempotente ejecutando los mismos servicios del dominio.
 */
export async function ejecutarSeed() {
  await ejecutarMigraciones();
  const db = obtenerDb();
  const now = new Date().toISOString();

  // 1. Usuarios iniciales (Admin y Trabajador)
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@sigch.test').toLowerCase();
  const adminNombre = process.env.SEED_ADMIN_NOMBRE || 'Administrador SIGCH';
  const adminPass = process.env.SEED_ADMIN_PASSWORD || 'Admin1234!';

  const trabEmail = (process.env.SEED_TRABAJADOR_EMAIL || 'trabajador@sigch.test').toLowerCase();
  const trabNombre = process.env.SEED_TRABAJADOR_NOMBRE || 'Trabajador Demo';
  const trabPass = process.env.SEED_TRABAJADOR_PASSWORD || 'Trabajador1234!';

  let [adminRow] = await db.select().from(usuarios).where(eq(usuarios.email, adminEmail)).limit(1);
  if (!adminRow) {
    const hash = await bcrypt.hash(adminPass, 10);
    [adminRow] = await db
      .insert(usuarios)
      .values({ email: adminEmail, nombre: adminNombre, passwordHash: hash, rol: 'admin', activo: true, createdAt: now })
      .returning();
  }
  const adminSesion: UsuarioSesion = {
    id: adminRow.id,
    email: adminRow.email,
    nombre: adminRow.nombre,
    rol: 'admin',
    activo: true
  };

  let [trabRow] = await db.select().from(usuarios).where(eq(usuarios.email, trabEmail)).limit(1);
  if (!trabRow) {
    const hash = await bcrypt.hash(trabPass, 10);
    [trabRow] = await db
      .insert(usuarios)
      .values({ email: trabEmail, nombre: trabNombre, passwordHash: hash, rol: 'trabajador', activo: true, createdAt: now })
      .returning();
  }
  const trabSesion: UsuarioSesion = {
    id: trabRow.id,
    email: trabRow.email,
    nombre: trabRow.nombre,
    rol: 'trabajador',
    activo: true
  };

  // 2. Escalas salariales Octubre 2026 y Noviembre 2026
  const escalasExistentes = await db.select({ vigenciaDesde: versionesEscala.vigenciaDesde }).from(versionesEscala);
  const vigencias = new Set(escalasExistentes.map((e) => e.vigenciaDesde));

  if (!vigencias.has('2026-10')) {
    await crearEscala(
      adminSesion,
      {
        nombre: 'Escala Octubre 2026 — Servicios Rápidos',
        convenio: '329/2000',
        rama: 'Servicios Rápidos',
        vigenciaDesde: '2026-10',
        parcial: false,
        parametros: {
          ...PARAMETROS_ESCALA_DEFECTO,
          adicNocturnoHora: 68560,
          adicNocturnoNoRemHora: 5073
        },
        filas: FILAS_OCTUBRE_2026
      },
      { origen: 'seed' }
    );
  }

  if (!vigencias.has('2026-11')) {
    await crearEscala(
      adminSesion,
      {
        nombre: 'Escala Oficial Noviembre 2026 — Servicios Rápidos',
        convenio: '329/2000',
        rama: 'Servicios Rápidos',
        vigenciaDesde: '2026-11',
        parcial: false,
        parametros: {
          ...PARAMETROS_ESCALA_DEFECTO,
          adicNocturnoHora: 73633,
          adicNocturnoNoRemHora: 1620
        },
        filas: FILAS_NOVIEMBRE_2026
      },
      { origen: 'seed' }
    );
  }

  // 3. Feriados 2026 y 2027
  const feriadosExistentes = await db.select({ fecha: feriados.fecha }).from(feriados);
  const fechasFer = new Set(feriadosExistentes.map((f) => f.fecha));
  for (const fer of FERIADOS_ARGENTINA) {
    if (!fechasFer.has(fer.fecha)) {
      await crearFeriado(adminSesion, fer);
    }
  }

  // 4. Perfiles laborales
  await guardarPerfil(trabSesion, {
    nombrePlanilla: process.env.SEED_TRABAJADOR_NOMBRE_PLANILLA || 'DEMO, TRABAJADOR',
    aliasPlanilla: ['Trabajador Demo', 'T. Demo'],
    legajo: process.env.SEED_TRABAJADOR_LEGAJO || '1988',
    cuil: process.env.SEED_TRABAJADOR_CUIL || null,
    codigoPuesto: Number(process.env.SEED_TRABAJADOR_PUESTO || '30'),
    fechaIngreso: process.env.SEED_TRABAJADOR_INGRESO || '2022-02-01',
    jornada: 'parcial',
    obraSocial: 'OS PERSONAL MOSAISTA'
  });

  await guardarPerfil(adminSesion, {
    nombrePlanilla: 'ADMIN, SISTEMA',
    aliasPlanilla: ['Admin'],
    legajo: '0001',
    cuil: null,
    codigoPuesto: 26,
    fechaIngreso: '2020-03-01',
    jornada: 'completa',
    obraSocial: 'OS PASTELEROS'
  });

  // 5. Jornadas y liquidaciones exactas del usuario trabajador (solo si no existen todavía)
  const jornadasPrevias = await db
    .select({ id: jornadas.id })
    .from(jornadas)
    .where(eq(jornadas.usuarioId, trabSesion.id))
    .limit(1);

  if (jornadasPrevias.length === 0) {
    // Octubre 2026 Q1: exactamente 4781 centésimas totales y 167 nocturnas
    const octQ1 = [
      { fecha: '2026-10-02', inicio: '12:00', fin: '19:00', observacion: 'Turno salón Q1' },
      { fecha: '2026-10-03', inicio: '16:20', fin: '22:40', observacion: 'Turno tarde-noche (100 min noct.)' },
      { fecha: '2026-10-05', inicio: '12:00', fin: '19:00' },
      { fecha: '2026-10-07', inicio: '12:00', fin: '19:00' },
      { fecha: '2026-10-09', inicio: '12:00', fin: '19:00' },
      { fecha: '2026-10-11', inicio: '12:00', fin: '19:00' },
      { fecha: '2026-10-14', inicio: '12:00', fin: '18:29', observacion: 'Cierre 1.ª quincena' }
    ];
    for (const j of octQ1) {
      await crearJornada(trabSesion, {
        fecha: j.fecha,
        tipo: 'trabajada',
        inicio: j.inicio,
        fin: j.fin,
        programadoInicio: j.inicio,
        programadoFin: j.fin,
        observacion: j.observacion ?? null
      });
    }

    // Octubre 2026 Q2: exactamente 2244 centésimas totales y 20 nocturnas + ausencia justificada
    const octQ2 = [
      { fecha: '2026-10-18', tipo: 'trabajada' as const, inicio: '12:00', fin: '20:00' },
      { fecha: '2026-10-21', tipo: 'ausencia_justificada' as const, observacion: 'Certificado médico (afecta premio Art. 50)' },
      { fecha: '2026-10-24', tipo: 'trabajada' as const, inicio: '13:00', fin: '20:10' },
      { fecha: '2026-10-28', tipo: 'trabajada' as const, inicio: '13:56', fin: '21:12', observacion: '12 min nocturnos post-21:00' }
    ];
    for (const j of octQ2) {
      await crearJornada(trabSesion, {
        fecha: j.fecha,
        tipo: j.tipo,
        inicio: j.inicio ?? null,
        fin: j.fin ?? null,
        programadoInicio: j.inicio ?? null,
        programadoFin: j.fin ?? null,
        observacion: j.observacion ?? null
      });
    }

    // Noviembre 2026 (12 jornadas variadas bajo escala Noviembre 2026 con extras y gerentes)
    const nov = [
      { fecha: '2026-11-02', tipo: 'trabajada' as const, programadoInicio: '14:00', programadoFin: '21:30', observacion: 'Inicio escala Noviembre 2026' },
      { fecha: '2026-11-04', tipo: 'trabajada' as const, programadoInicio: '16:00', programadoFin: '23:30', extrasAntesMin: 30, gerenteAutoriza: 'Marcos Díaz', observacion: 'Ingreso anticipado 30 min por falta en cocina' },
      { fecha: '2026-11-06', tipo: 'trabajada' as const, programadoInicio: '12:00', programadoFin: '19:00', extrasDespuesMin: 30, gerenteAutoriza: 'Sofía López', observacion: 'Extensión 30 min por pico de salón' },
      { fecha: '2026-11-08', tipo: 'trabajada' as const, programadoInicio: '17:00', programadoFin: '00:30', observacion: 'Cruce de medianoche nocturno' },
      { fecha: '2026-11-10', tipo: 'trabajada' as const, programadoInicio: '12:00', programadoFin: '19:00' },
      { fecha: '2026-11-12', tipo: 'franco' as const, observacion: 'Franco semanal' },
      { fecha: '2026-11-14', tipo: 'trabajada' as const, programadoInicio: '16:00', programadoFin: '23:00', extrasAntesMin: 15, extrasDespuesMin: 45, gerenteAutoriza: 'Marcos Díaz', observacion: 'Entré 15 min antes y me quedé 45 min para cierre' },
      { fecha: '2026-11-17', tipo: 'trabajada' as const, programadoInicio: '12:00', programadoFin: '19:00' },
      { fecha: '2026-11-19', tipo: 'trabajada' as const, programadoInicio: '15:00', programadoFin: '22:30', extrasDespuesMin: 30, gerenteAutoriza: 'Carlos Méndez', observacion: 'Cobertura de cierre' },
      { fecha: '2026-11-21', tipo: 'trabajada' as const, programadoInicio: '16:00', programadoFin: '23:30' },
      { fecha: '2026-11-23', tipo: 'trabajada' as const, programadoInicio: '12:00', programadoFin: '20:00', observacion: 'Feriado Día de la Soberanía Nacional (+150% Art. 63)' },
      { fecha: '2026-11-26', tipo: 'trabajada' as const, programadoInicio: '14:00', programadoFin: '21:30' },
      { fecha: '2026-11-28', tipo: 'trabajada' as const, programadoInicio: '16:00', programadoFin: '23:00' }
    ];
    for (const j of nov) {
      await crearJornada(trabSesion, {
        fecha: j.fecha,
        tipo: j.tipo,
        programadoInicio: j.programadoInicio ?? null,
        programadoFin: j.programadoFin ?? null,
        extrasAntesMin: j.extrasAntesMin ?? 0,
        extrasDespuesMin: j.extrasDespuesMin ?? 0,
        gerenteAutoriza: j.gerenteAutoriza ?? null,
        observacion: j.observacion ?? null
      });
    }
  }

  // 6. Liquidaciones de prueba (Octubre Q1 y Q2 cerradas y conciliadas al centavo + Noviembre Q1 borrador)
  const liqsPrevias = await db
    .select({ id: liquidaciones.id })
    .from(liquidaciones)
    .where(eq(liquidaciones.usuarioId, trabSesion.id))
    .limit(1);

  if (liqsPrevias.length === 0) {
    const lQ1 = await crearLiquidacion(trabSesion, {
      periodo: '2026-10',
      tipo: 'q1',
      presentismoModo: 'auto',
      netoOficial: 28921900,
      observacion: 'Conciliado al centavo contra recibo oficial 1.ª Quincena Octubre 2026.'
    });
    await cerrarLiquidacion(trabSesion, lQ1.id!);

    const lQ2 = await crearLiquidacion(trabSesion, {
      periodo: '2026-10',
      tipo: 'q2',
      presentismoModo: 'no',
      netoOficial: 9589200,
      observacion: 'Conciliado al centavo contra recibo oficial 2.ª Quincena Octubre 2026 (Obra Social Art. 92 ter).'
    });
    await cerrarLiquidacion(trabSesion, lQ2.id!);

    await crearLiquidacion(trabSesion, {
      periodo: '2026-11',
      tipo: 'q1',
      presentismoModo: 'auto',
      observacion: 'Borrador abierto bajo escala oficial Noviembre 2026.'
    });
  }

  return { adminEmail, trabEmail };
}

if (require.main === module) {
  ejecutarSeed()
    .then((info) => {
      console.log(`[SIGCH] Seed completado idempotentemente. Usuarios: ${info.adminEmail}, ${info.trabEmail}`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('[SIGCH] Error en seed:', err);
      process.exit(1);
    });
}
