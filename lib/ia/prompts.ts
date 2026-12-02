/**
 * Prompts oficiales para extracción documental con Google Gemini (Sección 9.3).
 */

export function construirPromptHorarios(params: {
  nombrePlanilla: string;
  alias: string[];
  mesSugerido: string;
}): string {
  const aliasTexto =
    params.alias.length > 0 ? params.alias.join(', ') : '(sin alias adicionales)';
  return `Sos un asistente que transcribe planillas de horarios laborales de locales de comida rápida en Argentina. Te paso un PDF con la grilla de turnos de varios empleados. Buscá ÚNICAMENTE la fila o columna del empleado cuyo nombre coincide con «${params.nombrePlanilla}» o alguno de estos alias: ${aliasTexto}. Ignorá mayúsculas, tildes, orden apellido/nombre e iniciales. Para cada día asignado devolvé la fecha completa en formato AAAA-MM-DD (si la planilla solo muestra día o día de la semana, deducí mes y año usando el encabezado; si no hay encabezado usá ${params.mesSugerido}), la hora de entrada y de salida en formato HH:mm de 24 horas (por ejemplo «16 a 23.30» → 16:00 y 23:30; «8-16» → 08:00 y 16:00). Si un día tiene dos tramos (turno cortado), devolvé dos turnos con la misma fecha. Si el día figura como franco, libre, F, no asignado o vacío, marcá esFranco=true sin horas. Si figura VACACIONES, marcá esFranco=true y esVacaciones=true. NO calcules cantidades de horas, NO clasifiques horas nocturnas ni feriados: solo transcribí. Copiá en textoOriginal el contenido literal de la celda. Indicá tu confianza de 0 a 1 por turno. Si no encontrás al empleado, devolvé empleadoEncontrado=false, turnos vacío y la lista de nombres detectados. Respondé solo con el JSON del esquema.`;
}

export function construirPromptConvenio(): string {
  return `Te paso el PDF de una escala salarial del Convenio Colectivo de Trabajo N.º 329/2000 (Federación de Trabajadores Pasteleros, Rama Servicios Rápidos). Extraé el mes y año de vigencia (AAAA-MM), y cada fila de la tabla de categorías: en una misma fila pueden figurar varios puestos separados por guiones, cada uno con su código entre paréntesis (por ejemplo «Cajero(16) - Postrero(4)»): devolvé todos los puestos de la fila con nombre y código numérico. Para cada fila devolvé básico mensual, no remunerativo mensual, valor hora y no remunerativo por hora como números (formato argentino: el punto separa miles y la coma decimales; «$ 6.919,91» → 6919.91). Extraé el adicional por jornada nocturna del Art. 54 (valor por hora y su parte no remunerativa) y los porcentajes de los artículos 50 (presentismo), 51 (antigüedad por año y años mínimos) y 63 (recargo de feriados expresado en veces). No inventes valores: si algo no figura, omitilo y agregá una advertencia. Respondé solo con el JSON del esquema.`;
}
