import { GoogleGenAI, Type, type Schema } from '@google/genai';
import type { ZodType, ZodTypeDef } from 'zod';
import { ApiError } from '@/lib/errores';

export interface InvocadorGemini {
  generarJson(args: {
    modelo: string;
    pdfBase64: string;
    mimeType?: string;
    prompt: string;
    responseSchema: Schema;
    signal: AbortSignal;
  }): Promise<string>;
}

let invocadorMock: InvocadorGemini | null = null;

/**
 * Permite inyectar un mock determinista en Vitest sin llamar a la red real.
 */
export function configurarMockGemini(mock: InvocadorGemini | null) {
  invocadorMock = mock;
}

export const RESPONSE_SCHEMA_HORARIOS: Schema = {
  type: Type.OBJECT,
  properties: {
    empleadoEncontrado: { type: Type.BOOLEAN },
    nombreDetectado: { type: Type.STRING, nullable: true },
    coincidencia: { type: Type.NUMBER },
    periodoDetectado: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        desde: { type: Type.STRING, nullable: true },
        hasta: { type: Type.STRING, nullable: true }
      }
    },
    turnos: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          fecha: { type: Type.STRING },
          entrada: { type: Type.STRING, nullable: true },
          salida: { type: Type.STRING, nullable: true },
          esFranco: { type: Type.BOOLEAN },
          esVacaciones: { type: Type.BOOLEAN, nullable: true },
          textoOriginal: { type: Type.STRING },
          confianza: { type: Type.NUMBER }
        },
        required: ['fecha', 'esFranco', 'textoOriginal', 'confianza']
      }
    },
    empleadosDetectados: {
      type: Type.ARRAY,
      items: { type: Type.STRING }
    },
    advertencias: {
      type: Type.ARRAY,
      items: { type: Type.STRING }
    }
  },
  required: ['empleadoEncontrado', 'turnos', 'empleadosDetectados', 'advertencias']
};

export const RESPONSE_SCHEMA_CONVENIO: Schema = {
  type: Type.OBJECT,
  properties: {
    convenio: { type: Type.STRING },
    rama: { type: Type.STRING },
    mesVigencia: { type: Type.STRING, nullable: true },
    filas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          puestos: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                codigo: { type: Type.INTEGER },
                nombre: { type: Type.STRING }
              },
              required: ['codigo', 'nombre']
            }
          },
          basicoMensual: { type: Type.NUMBER },
          noRemMensual: { type: Type.NUMBER },
          valorHora: { type: Type.NUMBER },
          noRemHora: { type: Type.NUMBER }
        },
        required: ['puestos', 'basicoMensual', 'noRemMensual', 'valorHora', 'noRemHora']
      }
    },
    jornadaNocturna: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        valorHora: { type: Type.NUMBER },
        noRemHora: { type: Type.NUMBER }
      },
      required: ['valorHora', 'noRemHora']
    },
    articulos: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        presentismoPct: { type: Type.NUMBER },
        antiguedadPctPorAnio: { type: Type.NUMBER },
        antiguedadAniosMinimos: { type: Type.INTEGER },
        feriadoRecargoVeces: { type: Type.NUMBER },
        diaGremio: { type: Type.STRING }
      }
    },
    advertencias: {
      type: Type.ARRAY,
      items: { type: Type.STRING }
    }
  },
  required: ['filas', 'advertencias']
};

function esErrorTransitorio(err: unknown): boolean {
  const status = (err as { status?: number; code?: number })?.status ?? (err as { code?: number })?.code;
  if (typeof status === 'number' && (status === 429 || status >= 500)) return true;
  const msg = String((err as Error)?.message || '');
  return /\b(429|500|502|503|504|RESOURCE_EXHAUSTED|UNAVAILABLE|timeout|ECONNRESET)\b/i.test(msg);
}

function esperar(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function crearInvocadorReal(apiKey: string): InvocadorGemini {
  const ai = new GoogleGenAI({ apiKey });
  return {
    async generarJson({ modelo, pdfBase64, mimeType, prompt, responseSchema }) {
      const response = await ai.models.generateContent({
        model: modelo,
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: mimeType || 'application/pdf',
                  data: pdfBase64
                }
              },
              { text: prompt }
            ]
          }
        ],
        config: {
          temperature: 0,
          responseMimeType: 'application/json',
          responseSchema
        }
      });
      return response.text ?? '';
    }
  };
}

/**
 * Conector único a Google Gemini (Sección 9.3, Acción Correctiva AC-1).
 * Reutilizado por importación de horarios y de escalas de convenio.
 * Reintenta 3 veces con backoff exponencial (1 s, 2 s, 4 s) y valida con Zod.
 */
export async function extraerJsonDePdf<T>(args: {
  pdf: Buffer;
  mimeType?: string;
  prompt: string;
  schema: Schema;
  zod: ZodType<T, ZodTypeDef, unknown>;
}): Promise<{ data: T; modelo: string; duracionMs: number }> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const modelo = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();

  if (!invocadorMock && !apiKey) {
    throw new ApiError(
      503,
      'IA_NO_CONFIGURADA',
      'La clave GEMINI_API_KEY no está configurada en el servidor. Podés cargar los datos manualmente.'
    );
  }

  const invocador = invocadorMock ?? crearInvocadorReal(apiKey);
  const pdfBase64 = args.pdf.toString('base64');
  const inicio = Date.now();
  const backoffs = [1000, 2000, 4000];
  let textoCrudo = '';
  let ultimoError: unknown = null;

  for (let intento = 0; intento < 3; intento++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 55_000);
    try {
      textoCrudo = await invocador.generarJson({
        modelo,
        pdfBase64,
        mimeType: args.mimeType || 'application/pdf',
        prompt: args.prompt,
        responseSchema: args.schema,
        signal: controller.signal
      });
      clearTimeout(timer);
      ultimoError = null;
      break;
    } catch (err) {
      clearTimeout(timer);
      ultimoError = err;
      if (intento < 2 && esErrorTransitorio(err)) {
        await esperar(backoffs[intento] ?? 1000);
        continue;
      }
      break;
    }
  }

  if (ultimoError) {
    throw new ApiError(
      503,
      'IA_NO_DISPONIBLE',
      'No se pudo obtener respuesta de Google Gemini tras los reintentos. Intentá nuevamente o cargá los datos manualmente.'
    );
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(textoCrudo);
  } catch {
    throw new ApiError(
      502,
      'IA_RESPUESTA_INVALIDA',
      'Google Gemini devolvió un formato no interpretable como JSON.'
    );
  }

  const validado = args.zod.safeParse(parsedRaw);
  if (!validado.success) {
    throw new ApiError(
      502,
      'IA_RESPUESTA_INVALIDA',
      'La respuesta estructurada de Gemini no cumple el esquema esperado.',
      validado.error.issues.map((i) => ({ campo: i.path.join('.'), mensaje: i.message }))
    );
  }

  return {
    data: validado.data,
    modelo,
    duracionMs: Date.now() - inicio
  };
}
