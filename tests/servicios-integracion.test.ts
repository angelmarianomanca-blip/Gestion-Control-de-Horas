import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { configurarDbParaTests, resetearConexionGlobal } from '@/lib/db';
import { ejecutarMigraciones } from '@/lib/db/migraciones';
import { ApiError } from '@/lib/errores';
import { PARAMETROS_ESCALA_DEFECTO } from '@/lib/dominio/motor-liquidacion';
import { configurarMockGemini } from '@/lib/ia/gemini';
import type { UsuarioSesion } from '@/lib/http/sesion';
import { crearEscala } from '@/lib/servicios/escalas';
import { crearFeriado } from '@/lib/servicios/feriados';
import {
  confirmarImportacionHorarios,
  importarPdfHorarios
} from '@/lib/servicios/importaciones-horarios';
import {
  crearJornada,
  editarJornada,
  listarJornadas,
  obtenerJornadaPorId
} from '@/lib/servicios/jornadas';
import {
  cerrarLiquidacion,
  crearLiquidacion,
  obtenerLiquidacionPorId
} from '@/lib/servicios/liquidaciones';
import { crearUsuario, listarUsuarios } from '@/lib/servicios/usuarios';
import { registrarCuenta } from '@/lib/servicios/autenticacion';
import { ejecutarSeed, FILAS_NOVIEMBRE_2026 } from '@/scripts/seed';

let dbFile = '';
let admin: UsuarioSesion;
let trab1: UsuarioSesion;
let trab2: UsuarioSesion;

describe('Tests de integración de servicios contra SQLite temporal (Sección 12.2)', () => {
  beforeEach(async () => {
    dbFile = path.join(os.tmpdir(), `sigch-test-${Date.now()}-${Math.random().toString(16).slice(2)}.db`);
    configurarDbParaTests(`file:${dbFile}`);
    await ejecutarMigraciones();
    await ejecutarSeed();

    // Recuperar sesiones de admin y trabajador sembrados
    const adminBase: UsuarioSesion = {
      id: 1,
      email: 'admin@sigch.test',
      nombre: 'Administrador SIGCH',
      rol: 'admin',
      activo: true
    };
    const lista = await listarUsuarios(adminBase, { page: 1, pageSize: 20 });
    const rowAdmin = lista.data.find((u) => u.rol === 'admin')!;
    const rowTrab = lista.data.find((u) => u.rol === 'trabajador')!;
    admin = { ...rowAdmin };
    trab1 = { ...rowTrab };

    const otro = await crearUsuario(admin, {
      nombre: 'Otro Trabajador',
      email: 'otro@sigch.test',
      password: 'Password1234!',
      rol: 'trabajador'
    });
    trab2 = { ...otro };
  });

  afterEach(() => {
    configurarMockGemini(null);
    resetearConexionGlobal();
    for (const suf of ['', '-wal', '-shm', '-journal']) {
      try {
        const f = `${dbFile}${suf}`;
        if (fs.existsSync(f)) fs.unlinkSync(f);
      } catch {
        // En Windows libSQL puede liberar el descriptor asíncronamente
      }
    }
  });

  it('Permisos 403 SIN_PERMISO de trabajador sobre rutas admin (escalas, feriados, usuarios)', async () => {
    await expect(
      crearFeriado(trab1, {
        fecha: '2026-09-15',
        nombre: 'Feriado Prohibido',
        tipo: 'nacional',
        aplicaRecargo: true
      })
    ).rejects.toMatchObject({ status: 403, code: 'SIN_PERMISO' });

    await expect(listarUsuarios(trab1)).rejects.toMatchObject({
      status: 403,
      code: 'SIN_PERMISO'
    });

    await expect(
      crearEscala(trab1, {
        nombre: 'Escala No Autorizada',
        convenio: '329/2000',
        rama: 'Servicios Rápidos',
        vigenciaDesde: '2026-12',
        parametros: { ...PARAMETROS_ESCALA_DEFECTO, adicNocturnoHora: 74000, adicNocturnoNoRemHora: 1700 },
        filas: FILAS_NOVIEMBRE_2026
      })
    ).rejects.toMatchObject({ status: 403, code: 'SIN_PERMISO' });
  });

  it('Aislamiento 404 NO_ENCONTRADO entre usuarios (incluso siendo admin)', async () => {
    const jPropia = await crearJornada(trab1, {
      fecha: '2026-11-29',
      tipo: 'trabajada',
      inicio: '12:00',
      fin: '19:00'
    });

    await expect(obtenerJornadaPorId(trab2, jPropia.id)).rejects.toMatchObject({
      status: 404,
      code: 'NO_ENCONTRADO'
    });

    await expect(obtenerJornadaPorId(admin, jPropia.id)).rejects.toMatchObject({
      status: 404,
      code: 'NO_ENCONTRADO'
    });
  });

  it('Bloqueo 409 PERIODO_CERRADO al intentar tocar jornadas de una quincena cerrada', async () => {
    // Octubre 2026 Q1 ya viene cerrada en el seed
    await expect(
      crearJornada(trab1, {
        fecha: '2026-10-08',
        tipo: 'trabajada',
        inicio: '12:00',
        fin: '18:00'
      })
    ).rejects.toMatchObject({ status: 409, code: 'PERIODO_CERRADO' });

    const { data: octJornadas } = await listarJornadas(trab1, { mes: '2026-10' });
    await expect(
      editarJornada(trab1, octJornadas[0].id, { observacion: 'Intento de edición' })
    ).rejects.toMatchObject({ status: 409, code: 'PERIODO_CERRADO' });
  });

  it('Inmutabilidad de liquidación cerrada tras cargar una nueva escala salarial', async () => {
    const liqAntes = await obtenerLiquidacionPorId(trab1, 1); // Octubre 2026 Q1 cerrada ($ 289.219,00)
    expect(liqAntes.estado).toBe('cerrada');
    expect(liqAntes.totales.neto).toBe(28921900);

    // Admin crea una nueva escala con vigencia posterior y valores mucho mayores
    await crearEscala(admin, {
      nombre: 'Escala Diciembre 2026 (+20%)',
      convenio: '329/2000',
      rama: 'Servicios Rápidos',
      vigenciaDesde: '2026-12',
      parametros: { ...PARAMETROS_ESCALA_DEFECTO, adicNocturnoHora: 90000, adicNocturnoNoRemHora: 2000 },
      filas: FILAS_NOVIEMBRE_2026.map((f) => ({
        ...f,
        basicoMensual: Math.round(f.basicoMensual * 1.2),
        valorHora: Math.round(f.valorHora * 1.2)
      }))
    });

    const liqDespues = await obtenerLiquidacionPorId(trab1, 1);
    expect(liqDespues.totales.neto).toBe(28921900);
    expect(liqDespues.conceptos).toEqual(liqAntes.conceptos);
  });

  it('Rollback transaccional de confirmación de importación ante conflicto con período cerrado', async () => {
    configurarMockGemini({
      async generarJson() {
        return JSON.stringify({
          empleadoEncontrado: true,
          nombreDetectado: 'DEMO, TRABAJADOR',
          coincidencia: 0.98,
          turnos: [
            // Primera fecha en período abierto (Noviembre 30)
            { fecha: '2026-11-30', entrada: '14:00', salida: '20:00', esFranco: false, textoOriginal: '14-20', confianza: 0.96 },
            // Segunda fecha en período CERRADO (Octubre 10) -> debe abortar y hacer rollback de la primera!
            { fecha: '2026-10-10', entrada: '12:00', salida: '18:00', esFranco: false, textoOriginal: '12-18', confianza: 0.95 }
          ],
          empleadosDetectados: ['DEMO, TRABAJADOR'],
          advertencias: []
        });
      }
    });

    const pdfFake = Buffer.from('%PDF-1.4\ncontenido-simulado', 'ascii');
    const { importacion } = await importarPdfHorarios(trab1, {
      archivoBuffer: pdfFake,
      archivoNombre: 'horarios-rollback.pdf',
      mimeType: 'application/pdf'
    });

    await expect(confirmarImportacionHorarios(trab1, importacion.id)).rejects.toThrow(ApiError);

    // Verificar que la jornada del 2026-11-30 NO quedó huérfana (rollback exitoso)
    const { data: nov30 } = await listarJornadas(trab1, { desde: '2026-11-30', hasta: '2026-11-30' });
    expect(nov30.length).toBe(0);
  });

  it('Reclasificación automática de jornadas de períodos abiertos al dar de alta un feriado', async () => {
    const j = await crearJornada(trab1, {
      fecha: '2026-11-29',
      tipo: 'trabajada',
      inicio: '12:00',
      fin: '18:00'
    });
    expect(j.minutosFeriado).toBe(0);

    const ferCreado = await crearFeriado(admin, {
      fecha: '2026-11-29',
      nombre: 'Feriado Extraordinario de Prueba',
      tipo: 'nacional',
      aplicaRecargo: true
    });
    expect(ferCreado.jornadasReclasificadas).toBeGreaterThanOrEqual(1);

    const jActualizada = await obtenerJornadaPorId(trab1, j.id);
    expect(jActualizada.minutosFeriado).toBe(360);
    expect(jActualizada.esFeriado).toBe(true);

    // Emitir y cerrar noviembre q2 para comprobar cierre limpio
    const lNovQ2 = await crearLiquidacion(trab1, { periodo: '2026-11', tipo: 'q2' });
    const cerrada = await cerrarLiquidacion(trab1, lNovQ2.id!);
    expect(cerrada.estado).toBe('cerrada');
    expect(cerrada.totales.neto).toBeGreaterThan(0);
    expect(cerrada.jornadasDetalle.length).toBeGreaterThanOrEqual(1);
    expect(cerrada.jornadasDetalle.some((x) => x.fecha === '2026-11-29')).toBe(true);
  });

  it('Registro dinámico multiusuario con aislamiento total y control de horas en recibo', async () => {
    const regA = await registrarCuenta({
      nombre: 'Usuario Uno',
      email: 'uno@sigch.test',
      password: 'Password1234!',
      codigoPuesto: 29,
      fechaIngreso: '2024-01-10'
    });
    const regB = await registrarCuenta({
      nombre: 'Usuario Dos',
      email: 'dos@sigch.test',
      password: 'Password1234!',
      codigoPuesto: 30,
      fechaIngreso: '2023-05-01'
    });

    const sesA: UsuarioSesion = { ...regA, activo: true };
    const sesB: UsuarioSesion = { ...regB, activo: true };

    await crearJornada(sesA, {
      fecha: '2026-11-05',
      tipo: 'trabajada',
      programadoInicio: '16:00',
      programadoFin: '21:00',
      extrasDespuesMin: 30,
      gerenteAutoriza: 'Matías'
    });

    const liqA = await crearLiquidacion(sesA, { periodo: '2026-11', tipo: 'q1' });
    expect(liqA.jornadasDetalle).toHaveLength(1);
    expect(liqA.jornadasDetalle[0].fecha).toBe('2026-11-05');
    expect(liqA.jornadasDetalle[0].gerenteAutoriza).toBe('Matías');

    // Usuario B no ve ninguna jornada ni liquidación de Usuario A
    const { data: jornadasB } = await listarJornadas(sesB, { mes: '2026-11' });
    expect(jornadasB).toHaveLength(0);
    await expect(obtenerLiquidacionPorId(sesB, liqA.id!)).rejects.toMatchObject({
      status: 404,
      code: 'NO_ENCONTRADO'
    });
  });
});
