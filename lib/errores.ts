/**
 * Clase única de errores de dominio y HTTP (Sección 10.4 y 11.9).
 */

export type CodigoErrorApi =
  | 'JSON_INVALIDO'
  | 'NO_AUTENTICADO'
  | 'CREDENCIALES_INVALIDAS'
  | 'SIN_PERMISO'
  | 'NO_ENCONTRADO'
  | 'ESCALA_NO_VIGENTE'
  | 'EMAIL_DUPLICADO'
  | 'VIGENCIA_DUPLICADA'
  | 'ESCALA_EN_USO'
  | 'FERIADO_DUPLICADO'
  | 'JORNADA_SUPERPUESTA'
  | 'PERIODO_CERRADO'
  | 'IMPORTACION_PROCESADA'
  | 'LIQUIDACION_EXISTENTE'
  | 'LIQUIDACION_CERRADA'
  | 'LIQUIDACION_ANULADA'
  | 'ARCHIVO_DEMASIADO_GRANDE'
  | 'VALIDACION'
  | 'ARCHIVO_INVALIDO'
  | 'PERFIL_INCOMPLETO'
  | 'PUESTO_INEXISTENTE'
  | 'EMPLEADO_NO_ENCONTRADO_EN_PDF'
  | 'CONTRASENA_ACTUAL_INCORRECTA'
  | 'OPERACION_SOBRE_SI_MISMO'
  | 'IA_RESPUESTA_INVALIDA'
  | 'IA_NO_CONFIGURADA'
  | 'IA_NO_DISPONIBLE'
  | 'ERROR_INTERNO';

export interface DetalleErrorCampo {
  campo: string;
  mensaje: string;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: CodigoErrorApi;
  public readonly details?: unknown;

  constructor(
    status: number,
    code: CodigoErrorApi,
    message: string,
    details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  toJSON() {
    return {
      error: {
        code: this.code,
        message: this.message,
        ...(this.details !== undefined ? { details: this.details } : {})
      }
    };
  }
}
