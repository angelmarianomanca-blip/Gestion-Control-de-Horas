export interface ResultadoAntiguedad {
  aniosCumplidos: number;
  porcentajeBp: number;
  proximoSaltoFecha: string | null;
  diasHastaProximoSalto: number | null;
}

/**
 * Implementa RF-P2 y Regla 6.4.6 (Antigüedad Art. 51 CCT 329/2000).
 * Los años cumplidos se miden contra el último día del mes liquidado.
 */
export function calcularAntiguedad(
  fechaIngreso: string | null | undefined,
  periodoAAAA_MM: string | null | undefined,
  pctPorAnio = 100,
  aniosMinimos = 2
): ResultadoAntiguedad {
  if (!fechaIngreso || !periodoAAAA_MM) {
    return {
      aniosCumplidos: 0,
      porcentajeBp: 0,
      proximoSaltoFecha: null,
      diasHastaProximoSalto: null
    };
  }

  const [iy, im, id] = fechaIngreso.split('-').map(Number);
  const [py, pm] = periodoAAAA_MM.split('-').map(Number);
  const ultimoDiaMes = new Date(Date.UTC(py, pm, 0)).getUTCDate();

  let anios = py - iy;
  if (pm < im || (pm === im && ultimoDiaMes < id)) {
    anios -= 1;
  }
  anios = Math.max(0, anios);

  const porcentajeBp = anios >= aniosMinimos ? anios * pctPorAnio : 0;
  const proximoAnioSalto = anios < aniosMinimos ? iy + aniosMinimos : iy + anios + 1;
  const proximoSaltoFecha = `${proximoAnioSalto}-${String(im).padStart(2, '0')}-${String(id).padStart(2, '0')}`;

  const hoyRef = new Date(Date.UTC(py, pm - 1, Math.min(15, ultimoDiaMes)));
  const saltoDate = new Date(Date.UTC(proximoAnioSalto, im - 1, id));
  const diasHastaProximoSalto = Math.round((saltoDate.getTime() - hoyRef.getTime()) / 86_400_000);

  return {
    aniosCumplidos: anios,
    porcentajeBp,
    proximoSaltoFecha,
    diasHastaProximoSalto
  };
}
