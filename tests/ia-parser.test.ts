import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { configurarDbParaTests, resetearConexionGlobal } from '@/lib/db';
import { ejecutarMigraciones } from '@/lib/db/migraciones';
import { PARAMETROS_ESCALA_DEFECTO, type EscalaDominio } from '@/lib/dominio/motor-liquidacion';
import { configurarMockGemini, extraerJsonDePdf, RESPONSE_SCHEMA_HORARIOS } from '@/lib/ia/gemini';
import { esquemaRespuestaIaHorarios } from '@/lib/esquemas/ia';
import type { UsuarioSesion } from '@/lib/http/sesion';
import { construirComparativaEscalas } from '@/lib/servicios/importaciones-convenio';
import { importarPdfHorarios } from '@/lib/servicios/importaciones-horarios';
import { listarUsuarios } from '@/lib/servicios/usuarios';
import { ejecutarSeed, FILAS_NOVIEMBRE_2026, FILAS_OCTUBRE_2026 } from '@/scripts/seed';

let dbFile = '';
let trab: UsuarioSesion;
let prevGeminiKey: string | undefined;

describe('Parser IA Gemini y Comparativa de Escalas (Sección 12.2)', () => {
  beforeEach(async () => {
    prevGeminiKey = process.env.GEMINI_API_KEY;
    dbFile = path.join(os.tmpdir(), `sigch-ia-${Date.now()}-${Math.random().toString(16).slice(2)}.db`);
    configurarDbParaTests(`file:${dbFile}`);
    await ejecutarMigraciones();
    await ejecutarSeed();

    const adminBase: UsuarioSesion = {
      id: 1,
      email: 'admin@sigch.test',
      nombre: 'Administrador SIGCH',
      rol: 'admin',
      activo: true
    };
    const { data } = await listarUsuarios(adminBase);
    trab = data.find((u) => u.rol === 'trabajador')!;
  });

  afterEach(() => {
    configurarMockGemini(null);
    if (prevGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevGeminiKey;
    resetearConexionGlobal();
    for (const suf of ['', '-wal', '-shm', '-journal']) {
      try {
        const f = `${dbFile}${suf}`;
        if (fs.existsSync(f)) fs.unlinkSync(f);
      } catch {
        // Liberación asíncrona de archivo temporal en Windows
      }
    }
  });

  it('Ausencia de GEMINI_API_KEY devuelve 503 IA_NO_CONFIGURADA', async () => {
    configurarMockGemini(null);
    delete process.env.GEMINI_API_KEY;
    await expect(
      extraerJsonDePdf({
        pdf: Buffer.from('%PDF-1.4\n'),
        prompt: 'test',
        schema: RESPONSE_SCHEMA_HORARIOS,
        zod: esquemaRespuestaIaHorarios
      })
    ).rejects.toMatchObject({ status: 503, code: 'IA_NO_CONFIGURADA' });
  });

  it('Respuesta JSON inválida de Gemini devuelve 502 IA_RESPUESTA_INVALIDA', async () => {
    configurarMockGemini({
      async generarJson() {
        return JSON.stringify({ empleadoEncontrado: 'no-es-booleano', turnos: 'invalido' });
      }
    });

    await expect(
      extraerJsonDePdf({
        pdf: Buffer.from('%PDF-1.4\n'),
        prompt: 'test',
        schema: RESPONSE_SCHEMA_HORARIOS,
        zod: esquemaRespuestaIaHorarios
      })
    ).rejects.toMatchObject({ status: 502, code: 'IA_RESPUESTA_INVALIDA' });
  });

  it('Empleado no encontrado en PDF devuelve 422 EMPLEADO_NO_ENCONTRADO_EN_PDF con lista de nombres', async () => {
    configurarMockGemini({
      async generarJson() {
        return JSON.stringify({
          empleadoEncontrado: false,
          nombreDetectado: null,
          coincidencia: 0,
          turnos: [],
          empleadosDetectados: ['PEREZ, JUAN', 'GOMEZ, LAURA', 'MANCA, ANGEL MARIANO'],
          advertencias: ['No se encontró coincidencia exacta.']
        });
      }
    });

    await expect(
      importarPdfHorarios(trab, {
        archivoBuffer: Buffer.from('%PDF-1.4\nfake-pdf-body', 'ascii'),
        archivoNombre: 'planilla.pdf',
        mimeType: 'application/pdf'
      })
    ).rejects.toMatchObject({
      status: 422,
      code: 'EMPLEADO_NO_ENCONTRADO_EN_PDF',
      details: expect.objectContaining({
        empleadosDetectados: ['PEREZ, JUAN', 'GOMEZ, LAURA', 'MANCA, ANGEL MARIANO']
      })
    });
  });

  it('Comparativa «Antes vs. Después» Octubre 2026 vs. Noviembre 2026 verifica +7,40% en básico y 2,20% no rem.', () => {
    const escalaOct: EscalaDominio = {
      id: 1,
      nombre: 'Escala Octubre 2026',
      vigenciaDesde: '2026-10',
      parametros: { ...PARAMETROS_ESCALA_DEFECTO, adicNocturnoHora: 68560, adicNocturnoNoRemHora: 5073 },
      filas: FILAS_OCTUBRE_2026
    };

    const comp = construirComparativaEscalas(FILAS_NOVIEMBRE_2026, escalaOct);
    const filaEmpB = comp.filas.find((f) => f.puestos.some((p) => p.codigo === 30))!;

    expect(filaEmpB).toBeDefined();
    expect(filaEmpB.basicoAnterior).toBe(122389200);
    expect(filaEmpB.basicoNuevo).toBe(131449900);
    // Incremento exacto: (131449900 - 122389200) / 122389200 = +7.40%
    expect(filaEmpB.pctBasico).toBeCloseTo(7.4, 1);
    // Nuevo No Remunerativo Noviembre = 2891900 / 131449900 ≈ 2.20%
    const pctNoRemSobreBasico = (filaEmpB.noRemNuevo / filaEmpB.basicoNuevo) * 100;
    expect(pctNoRemSobreBasico).toBeCloseTo(2.2, 1);
    expect(comp.puestosFaltantes.length).toBe(0);
  });
});
