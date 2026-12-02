/* ==========================================================================
   SIGCH v1.0 — Lector Real de PDFs de Horarios (PDF.js local + Gemini Vision API)
   Extrae datos REALES del PDF subido por el usuario — sin inventar turnos.
   ========================================================================== */

(function (global) {
  'use strict';

  const MESES_MAP = {
    enero: 1, ene: 1, jan: 1,
    febrero: 2, feb: 2,
    marzo: 3, mar: 3,
    abril: 4, abr: 4, apr: 4,
    mayo: 5, may: 5,
    junio: 6, jun: 6,
    julio: 7, jul: 7,
    agosto: 8, ago: 8, aug: 8,
    septiembre: 9, setiembre: 9, sep: 9, set: 9,
    octubre: 10, oct: 10,
    noviembre: 11, nov: 11,
    diciembre: 12, dic: 12, dec: 12
  };

  const DIAS_SEM_REGEX = /\b(lun(?:es)?|mar(?:tes)?|mi[eé](?:rcoles)?|jue(?:ves)?|vie(?:rnes)?|s[aá]b(?:ado)?|dom(?:ingo)?|mon|tue|wed|thu|fri|sat|sun)\b/i;

  function normalizar(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function esFechaValida(y, m, d) {
    if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function formatearHora(h, m = 0) {
    const hh = Number(h);
    const mm = Number(m);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return null;
    if (hh === 24 && mm === 0) return '00:00';
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
    return `${pad2(hh)}:${pad2(mm)}`;
  }

  // Extrae todos los tramos horarios (entrada/salida) de un texto de celda
  function parsearTurnosEnTexto(texto) {
    const raw = String(texto || '').trim();
    if (!raw) return { turnos: [], esFranco: false };

    const limpio = raw.replace(/\bhs?\.?\b/gi, '').replace(/\s+/g, ' ').trim();
    const turnos = [];

    // 1. Pares explícitos con separador: "16:00 - 23:30", "16.00 a 23.30", "16 a 23:30", "8-16", "16:00/23:30"
    const reRango = /(\d{1,2})(?:[:.](\d{2}))?\s*(?:a|-|–|—|\/|al|hasta)\s*(\d{1,2})(?:[:.](\d{2}))?(?!\d)/gi;
    let m;
    while ((m = reRango.exec(limpio)) !== null) {
      const h1 = Number(m[1]);
      const min1 = m[2] !== undefined ? Number(m[2]) : 0;
      const h2 = Number(m[3]);
      const min2 = m[4] !== undefined ? Number(m[4]) : 0;
      // Evitar confundir fechas tipo "16/11" (si separador es "/" y ambos sin minutos)
      const matchStr = m[0];
      if (matchStr.includes('/') && m[2] === undefined && m[4] === undefined) continue;
      // Evitar confundir años o números sueltos
      if (h1 > 24 || h2 > 24) continue;
      const entrada = formatearHora(h1, min1);
      const salida = formatearHora(h2, min2);
      if (entrada && salida && entrada !== salida) {
        turnos.push({ entrada, salida, textoOriginal: matchStr.trim() });
      }
    }

    // 2. Si no hubo separador explícito, buscar pares de horas con ":" o "." (ej: "16:00 23:30" o celdas apiladas en 2 líneas)
    if (turnos.length === 0) {
      const reHora = /\b(\d{1,2})[:.](\d{2})\b/g;
      const horas = [];
      while ((m = reHora.exec(limpio)) !== null) {
        const h = formatearHora(m[1], m[2]);
        if (h) horas.push(h);
      }
      for (let i = 0; i + 1 < horas.length; i += 2) {
        if (horas[i] !== horas[i + 1]) {
          turnos.push({ entrada: horas[i], salida: horas[i + 1], textoOriginal: `${horas[i]} - ${horas[i + 1]}` });
        }
      }
    }

    if (turnos.length > 0) {
      return { turnos, esFranco: false };
    }

    // 3. Detectar vacaciones / licencia anual
    const norm = normalizar(raw);
    if (/\b(vacaciones|licencia|lic\b)/.test(norm)) {
      return { turnos: [], esFranco: true, esVacaciones: true };
    }

    // 4. Detectar franco / libre / no asignado / off / F
    if (/^(f|fr|franco|libre|off|descanso|l|dia libre|sin turno|no asignado)$/.test(norm) || /\b(franco|libre|descanso|off|no asignado)\b/.test(norm)) {
      return { turnos: [], esFranco: true, esVacaciones: false };
    }

    return { turnos: [], esFranco: false, esVacaciones: false };
  }

  // Detecta año y mes base a partir de todo el texto del PDF
  function detectarPeriodoBase(textoCompleto, mesSugerido) {
    const [sugY, sugM] = (mesSugerido || '2026-11').split('-').map(Number);

    // Buscar fecha completa dd/mm/yyyy o dd-mm-yyyy
    const reFull = /\b(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})\b/g;
    const fechas = [];
    let m;
    while ((m = reFull.exec(textoCompleto)) !== null) {
      const d = Number(m[1]), mo = Number(m[2]), y = Number(m[3]);
      if (esFechaValida(y, mo, d)) fechas.push({ y, m: mo, d });
    }
    if (fechas.length > 0) {
      return { year: fechas[0].y, month: fechas[0].m, primeraFecha: fechas[0] };
    }

    // Buscar fecha ISO yyyy-mm-dd
    const reIso = /\b(20\d{2})-(\d{2})-(\d{2})\b/;
    const mi = reIso.exec(textoCompleto);
    if (mi && esFechaValida(Number(mi[1]), Number(mi[2]), Number(mi[3]))) {
      return { year: Number(mi[1]), month: Number(mi[2]), primeraFecha: { y: Number(mi[1]), m: Number(mi[2]), d: Number(mi[3]) } };
    }

    // Buscar nombre de mes + año (ej: "Noviembre 2026" o "Nov 2026")
    const norm = normalizar(textoCompleto);
    const reMesAnio = /\b(enero|ene|febrero|feb|marzo|mar|abril|abr|mayo|may|junio|jun|julio|jul|agosto|ago|septiembre|setiembre|sep|set|octubre|oct|noviembre|nov|diciembre|dic)\s+(?:de\s+)?(20\d{2})\b/i;
    const mma = reMesAnio.exec(norm);
    if (mma) {
      return { year: Number(mma[2]), month: MESES_MAP[mma[1].toLowerCase()] || sugM, primeraFecha: null };
    }

    // Buscar fecha corta dd/mm
    const reShort = /\b(\d{1,2})\/(\d{1,2})\b/;
    const ms = reShort.exec(textoCompleto);
    if (ms && Number(ms[2]) >= 1 && Number(ms[2]) <= 12 && Number(ms[1]) >= 1 && Number(ms[1]) <= 31) {
      return { year: sugY, month: Number(ms[2]), primeraFecha: { y: sugY, m: Number(ms[2]), d: Number(ms[1]) } };
    }

    return { year: sugY, month: sugM, primeraFecha: null };
  }

  // Agrupa ítems de PDF.js en filas horizontales (orden de arriba hacia abajo)
  function agruparEnFilas(items, toleranciaY = 6) {
    const clean = items
      .filter((it) => it.str && it.str.trim() !== '')
      .map((it) => ({
        str: it.str.trim(),
        x: it.transform[4],
        y: it.transform[5],
        w: it.width || (it.str.length * 5)
      }));

    // Ordenar por Y descendente (arriba->abajo en PDF) y luego X ascendente
    clean.sort((a, b) => (b.y - a.y) || (a.x - b.x));

    const filas = [];
    for (const item of clean) {
      let fila = filas.find((f) => Math.abs(f.y - item.y) <= toleranciaY);
      if (!fila) {
        fila = { y: item.y, items: [] };
        filas.push(fila);
      }
      fila.items.push(item);
    }

    for (const f of filas) {
      f.items.sort((a, b) => a.x - b.x);
      f.texto = f.items.map((i) => i.str).join(' ');
    }
    return filas;
  }

  // Parsea una cadena de encabezado de fecha completa (ej. "Martes 01 Dic. 2026", "Lunes 30 Nov 2026", "01/12/2026", "16-Nov")
  function parsearFechaColumna(texto, yearFallback, monthFallback) {
    const s = String(texto || '').trim();
    if (!s) return null;

    // 1. Formato McDonald's / Planillas completas: "[DíaSem] 01 Dic. 2026" o "01 Dic. 2026" o "30 Nov 2026"
    let m = s.match(/(?:(?:lun|mar|mi[eé]|jue|vie|s[aá]b|dom|mon|tue|wed|thu|fri|sat|sun)[a-z\u00e0-\u00ff]*\.?\s+)?(\d{1,2})\s+(?:de\s+)?(enero|ene|febrero|feb|marzo|mar|abril|abr|mayo|may|junio|jun|julio|jul|agosto|ago|septiembre|setiembre|sep|set|octubre|oct|noviembre|nov|diciembre|dic|jan|apr|aug|dec)[a-z]*\.?(?:\s+(?:de\s+)?(20\d{2}|\d{2}))?/i);
    if (m) {
      const d = Number(m[1]);
      const mesKey = normalizar(m[2]);
      const mo = MESES_MAP[mesKey] || MESES_MAP[mesKey.slice(0, 3)] || monthFallback;
      const y = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : yearFallback;
      if (esFechaValida(y, mo, d)) {
        return `${y}-${pad2(mo)}-${pad2(d)}`;
      }
    }

    // 2. dd/mm o dd/mm/yyyy o dd-mm
    m = s.match(/(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](20\d{2}|\d{2}))?/);
    if (m) {
      const d = Number(m[1]);
      const mo = Number(m[2]);
      const y = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : yearFallback;
      if (esFechaValida(y, mo, d)) {
        return `${y}-${pad2(mo)}-${pad2(d)}`;
      }
    }

    // 3. "Lun 16" (solo si NO viene seguido de nombre de mes, ya capturado en paso 1)
    m = s.match(/^(?:lun|mar|mi[eé]|jue|vie|s[aá]b|dom|mon|tue|wed|thu|fri|sat|sun)[a-z\u00e0-\u00ff]*\.?\s+(\d{1,2})$/i);
    if (m) {
      const d = Number(m[1]);
      if (esFechaValida(yearFallback, monthFallback, d)) {
        return `${yearFallback}-${pad2(monthFallback)}-${pad2(d)}`;
      }
    }

    return null;
  }

  // Agrupa tokens horizontales cercanos dentro de una fila de encabezado (por si "Martes", "01", "Dic.", "2026" vienen en ítems separados)
  function agruparTokensCercanosEnFila(items, maxGapX = 14) {
    const grupos = [];
    for (const it of items) {
      const prev = grupos[grupos.length - 1];
      if (prev && (it.x - prev.rightX) <= maxGapX) {
        prev.str += ' ' + it.str;
        prev.rightX = Math.max(prev.rightX, it.x + it.w);
        prev.w = prev.rightX - prev.x;
      } else {
        grupos.push({ str: it.str, x: it.x, w: it.w, rightX: it.x + it.w, y: it.y });
      }
    }
    return grupos;
  }

  // Detecta columnas de fechas en una página (encabezados horizontales)
  function detectarColumnasFecha(filas, periodoBase) {
    const { year, month } = periodoBase;
    let mejorCols = [];

    for (let i = 0; i < Math.min(filas.length, 25); i++) {
      const f = filas[i];
      const cols = [];

      // Combinar con la fila inmediatamente inferior si la actual tiene nombres de días y la siguiente números
      const siguiente = filas[i + 1];
      const cercaAbajo = siguiente && (f.y - siguiente.y) <= 18;

      // Primero intentar con tokens agrupados por cercanía horizontal (ej. "Lunes" + "30" + "Nov." + "2026")
      const grupos = agruparTokensCercanosEnFila(f.items, 14);
      for (const it of grupos) {
        const cx = it.x + it.w / 2;
        const fechaParsed = parsearFechaColumna(it.str, year, month);
        if (fechaParsed) {
          cols.push({ x: cx, fecha: fechaParsed, label: it.str });
          continue;
        }

        // Caso 3: Día de semana arriba + fecha/número justo debajo en misma X
        if (DIAS_SEM_REGEX.test(it.str) && cercaAbajo) {
          const sub = siguiente.items.find((si) => Math.abs((si.x + si.w / 2) - cx) <= 32);
          if (sub) {
            const subFecha = parsearFechaColumna(`${it.str} ${sub.str}`, year, month);
            if (subFecha) {
              cols.push({ x: cx, fecha: subFecha, label: `${it.str} ${sub.str}` });
              continue;
            }
          }
        }
      }

      // Caso 4: Secuencia de números de día 1..31 en la misma fila (ej. 16 17 18 19 20 21 22)
      if (cols.length < 4) {
        const numCols = [];
        for (const it of f.items) {
          if (/^\d{1,2}$/.test(it.str)) {
            const d = Number(it.str);
            if (d >= 1 && d <= 31) {
              numCols.push({ x: it.x + it.w / 2, dia: d, label: it.str });
            }
          }
        }
        if (numCols.length >= 5) {
          let crecientes = 0;
          for (let k = 1; k < numCols.length; k++) {
            const diff = numCols[k].dia - numCols[k - 1].dia;
            if (diff === 1 || (numCols[k - 1].dia >= 28 && numCols[k].dia === 1)) crecientes++;
          }
          if (crecientes >= numCols.length - 2) {
            let curY = year, curM = month;
            const mapped = [];
            for (let k = 0; k < numCols.length; k++) {
              if (k > 0 && numCols[k].dia < numCols[k - 1].dia) {
                curM += 1;
                if (curM > 12) { curM = 1; curY += 1; }
              }
              if (esFechaValida(curY, curM, numCols[k].dia)) {
                mapped.push({ x: numCols[k].x, fecha: `${curY}-${pad2(curM)}-${pad2(numCols[k].dia)}`, label: numCols[k].label });
              }
            }
            if (mapped.length > cols.length) {
              cols.length = 0;
              cols.push(...mapped);
            }
          }
        }
      }

      if (cols.length > mejorCols.length) {
        mejorCols = cols;
      }
    }

    // Ordenar por X y eliminar duplicados muy cercanos
    mejorCols.sort((a, b) => a.x - b.x);
    const dedup = [];
    for (const c of mejorCols) {
      if (dedup.length === 0 || Math.abs(c.x - dedup[dedup.length - 1].x) > 15) {
        dedup.push(c);
      }
    }
    return dedup;
  }

  // Puntúa cuánto coincide una fila con el nombre buscado (y alias)
  function puntuarCoincidenciaNombre(textoFila, nombresObjetivos) {
    const filaNorm = normalizar(textoFila);
    if (!filaNorm) return 0;
    const filaTokens = filaNorm.split(' ').filter((w) => w.length >= 2);
    let best = 0;

    for (const objetivo of nombresObjetivos) {
      const objNorm = normalizar(objetivo);
      if (!objNorm) continue;
      if (filaNorm.includes(objNorm)) {
        best = Math.max(best, 0.99);
        continue;
      }
      const tokens = objNorm.split(' ').filter((w) => w.length >= 2);
      if (tokens.length === 0) continue;
      let scoreSum = 0;
      for (const tk of tokens) {
        if (filaTokens.includes(tk)) scoreSum += 1;
        else if (filaNorm.includes(tk)) scoreSum += 0.78;
      }
      const score = scoreSum / tokens.length;
      if (score > best) best = score;
    }
    return best;
  }

  // Extrae lista real de nombres candidatos de la columna izquierda del PDF
  function extraerNombresCandidatos(paginasFilas, colFechaMinX) {
    const ignorar = /^(empleado|nombre|apellido|legajo|puesto|categoria|total|horas|horarios|fecha|semana|turno|local|sucursal|gerente|pagina|lunes|martes|miercoles|jueves|viernes|sabado|domingo|franco|libre)$/i;
    const encontrados = [];
    const vistos = new Set();

    for (const filas of paginasFilas) {
      for (const f of filas) {
        const izq = f.items
          .filter((it) => (colFechaMinX ? it.x < colFechaMinX - 10 : it.x < 220))
          .map((it) => it.str)
          .join(' ')
          .replace(/\b\d{1,2}[:.]\d{2}\b/g, '')
          .replace(/\b\d{3,}\b/g, '')
          .replace(/\s+/g, ' ')
          .trim();

        const norm = normalizar(izq);
        if (izq.length >= 4 && izq.length <= 48 && /[a-zA-ZÁÉÍÓÚÑáéíóúñ]{3,}/.test(izq)) {
          const palabras = norm.split(' ').filter(Boolean);
          if (palabras.length >= 1 && palabras.length <= 5 && !palabras.every((p) => ignorar.test(p))) {
            if (!vistos.has(norm)) {
              vistos.add(norm);
              encontrados.push(izq);
            }
          }
        }
      }
    }
    return encontrados.slice(0, 30);
  }

  // --- Extracción REAL con PDF.js en el navegador ---
  async function extraerConPdfJs(file, nombreObjetivo, alias = [], mesSugerido = '2026-11') {
    if (typeof global.pdfjsLib === 'undefined') {
      throw new Error('La librería PDF.js no se cargó todavía. Verificá tu conexión a internet o recargá la página.');
    }
    global.pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    const buffer = await file.arrayBuffer();
    const pdf = await global.pdfjsLib.getDocument({ data: buffer }).promise;

    const paginasFilas = [];
    let textoCompleto = '';

    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      const filas = agruparEnFilas(tc.items, 6);
      paginasFilas.push(filas);
      textoCompleto += `\n--- Página ${p} ---\n` + filas.map((f) => f.texto).join('\n');
    }

    const textoLimpioTotal = textoCompleto.replace(/--- Página \d+ ---/g, '').trim();
    if (textoLimpioTotal.length < 25) {
      return {
        esEscaneado: true,
        empleadoEncontrado: false,
        nombreDetectado: null,
        coincidencia: 0,
        turnos: [],
        empleadosDetectados: [],
        textoCrudo: textoLimpioTotal,
        advertencias: [
          'Este PDF no contiene texto seleccionable (parece ser una imagen o foto escaneada). Conectá tu clave gratuita de Google Gemini para leerlo con IA visual, o cargá los días manualmente.'
        ]
      };
    }

    const periodoBase = detectarPeriodoBase(textoCompleto, mesSugerido);
    const objetivos = [nombreObjetivo, ...(alias || [])].filter((s) => s && s.trim());

    // Buscar columnas de fecha en cada página (si una página no repite encabezado, hereda las de página 1)
    const columnasPorPagina = [];
    let ultimasCols = [];
    for (const filas of paginasFilas) {
      const cols = detectarColumnasFecha(filas, periodoBase);
      if (cols.length >= 3) {
        ultimasCols = cols;
        columnasPorPagina.push(cols);
      } else {
        columnasPorPagina.push(ultimasCols);
      }
    }

    const colFechaMinX = ultimasCols.length > 0 ? ultimasCols[0].x : null;
    const candidatos = extraerNombresCandidatos(paginasFilas, colFechaMinX);

    // Buscar filas que coincidan con el nombre buscado
    const turnosExtraidos = [];
    let mejorCoincidencia = 0;
    let nombreDetectado = null;
    const advertencias = [];

    for (let pIdx = 0; pIdx < paginasFilas.length; pIdx++) {
      const filas = paginasFilas[pIdx];
      const cols = columnasPorPagina[pIdx] || [];

      for (let rIdx = 0; rIdx < filas.length; rIdx++) {
        const fila = filas[rIdx];
        const textoIzq = colFechaMinX
          ? fila.items.filter((it) => it.x < colFechaMinX + 20).map((it) => it.str).join(' ')
          : fila.texto;

        // Para nombres que ocupan 2 líneas en la columna izquierda (ej. "ARIADNA MILAGROS CRUZ" / "CAYATA"), sumar sub-línea cercana si solo tiene nombre
        const nextRow = filas[rIdx + 1];
        let textoIzqExtendido = textoIzq;
        if (nextRow && (fila.y - nextRow.y) <= 16 && colFechaMinX) {
          const nextTieneHorarios = nextRow.items.some((it) => it.x >= colFechaMinX - 15 && /\d{1,2}[:.]\d{2}|libre|franco|no asignado|vacaciones/i.test(it.str));
          if (!nextTieneHorarios) {
            const extraNombre = nextRow.items.filter((it) => it.x < colFechaMinX - 10).map((it) => it.str).join(' ').trim();
            if (extraNombre) textoIzqExtendido = `${textoIzq} ${extraNombre}`.trim();
          }
        }

        const score = Math.max(
          puntuarCoincidenciaNombre(textoIzqExtendido, objetivos),
          puntuarCoincidenciaNombre(fila.texto, objetivos) * 0.92
        );

        if (score >= 0.55) {
          if (score > mejorCoincidencia) {
            mejorCoincidencia = score;
            nombreDetectado = (textoIzqExtendido || nombreObjetivo).replace(/\b\d{1,2}[:.]\d{2}\b.*/g, '').trim() || nombreObjetivo;
          }

          // Incluir sub-fila contigua debajo si forma parte de la misma banda (ej: entrada arriba, salida abajo)
          const bandaItems = [...fila.items];
          for (let sub = 1; sub <= 2 && rIdx + sub < filas.length; sub++) {
            const nextF = filas[rIdx + sub];
            const distY = fila.y - nextF.y;
            if (distY > 24) break;
            const nextIzq = colFechaMinX
              ? nextF.items.filter((it) => it.x < colFechaMinX - 15).map((it) => it.str).join(' ').trim()
              : '';
            // Si la sub-fila tiene otro nombre de persona a la izquierda, cortar aquí
            if (nextIzq.length >= 4 && /[a-zA-Z]{3,}/.test(nextIzq) && puntuarCoincidenciaNombre(nextIzq, objetivos) < 0.4) {
              break;
            }
            // Si la sub-fila tiene horarios o francos en la zona de columnas, sumarla
            const zonaDer = colFechaMinX ? nextF.items.filter((it) => it.x >= colFechaMinX - 15) : nextF.items;
            if (zonaDer.some((it) => /\d{1,2}[:.]\d{2}|franco|libre|off|\bf\b/i.test(it.str))) {
              bandaItems.push(...zonaDer);
            }
          }

          // Modo 1: Grilla con columnas de fecha detectadas
          if (cols.length >= 3) {
            const celdas = cols.map(() => []);
            for (const it of bandaItems) {
              const cx = it.x + it.w / 2;
              if (cx < cols[0].x - 35) continue; // Es el nombre a la izquierda
              // Asignar a la columna X más cercana
              let bestC = 0;
              let bestDist = Infinity;
              for (let c = 0; c < cols.length; c++) {
                const dist = Math.abs(cx - cols[c].x);
                if (dist < bestDist) {
                  bestDist = dist;
                  bestC = c;
                }
              }
              if (bestDist <= 65) {
                celdas[bestC].push(it);
              }
            }

            for (let c = 0; c < cols.length; c++) {
              if (celdas[c].length === 0) continue;
              // Ordenar tokens dentro de la celda de arriba->abajo y luego izq->der
              celdas[c].sort((a, b) => (Math.abs(a.y - b.y) > 4 ? b.y - a.y : a.x - b.x));
              const textoCelda = celdas[c].map((x) => x.str).join(' ');
              const parsed = parsearTurnosEnTexto(textoCelda);

              if (parsed.turnos.length > 0) {
                for (const t of parsed.turnos) {
                  turnosExtraidos.push({
                    fecha: cols[c].fecha,
                    entrada: t.entrada,
                    salida: t.salida,
                    esFranco: false,
                    extrasAntesMin: 0,
                    extrasDespuesMin: 0,
                    gerenteAutoriza: '',
                    textoOriginal: textoCelda,
                    confianza: score >= 0.85 ? 0.94 : 0.78
                  });
                }
              } else if (parsed.esFranco) {
                turnosExtraidos.push({
                  fecha: cols[c].fecha,
                  entrada: '',
                  salida: '',
                  esFranco: true,
                  esVacaciones: !!parsed.esVacaciones,
                  extrasAntesMin: 0,
                  extrasDespuesMin: 0,
                  gerenteAutoriza: '',
                  textoOriginal: textoCelda,
                  confianza: 0.95
                });
              }
            }
          } else {
            // Modo 2: Sin columnas detectadas — intentar parseo en la misma fila o bloque vertical
            const parsedMisma = parsearTurnosEnTexto(fila.texto);
            if (parsedMisma.turnos.length > 0) {
              const fechaEnFila = detectarPeriodoBase(fila.texto, mesSugerido).primeraFecha;
              const fechaStr = fechaEnFila
                ? `${fechaEnFila.y}-${pad2(fechaEnFila.m)}-${pad2(fechaEnFila.d)}`
                : `${periodoBase.year}-${pad2(periodoBase.month)}-01`;
              for (const t of parsedMisma.turnos) {
                turnosExtraidos.push({
                  fecha: fechaStr,
                  entrada: t.entrada,
                  salida: t.salida,
                  esFranco: false,
                  extrasAntesMin: 0,
                  extrasDespuesMin: 0,
                  gerenteAutoriza: '',
                  textoOriginal: fila.texto,
                  confianza: 0.72
                });
              }
            }
          }
        }
      }
    }

    // Modo 3: Planilla vertical (encabezado con nombre del empleado y luego filas de fechas dd/mm + horarios)
    if (turnosExtraidos.length === 0 && mejorCoincidencia >= 0.55) {
      const lineas = textoCompleto.split('\n');
      let enBloqueEmpleado = false;
      for (const linea of lineas) {
        const sc = puntuarCoincidenciaNombre(linea, objetivos);
        if (sc >= 0.55) { enBloqueEmpleado = true; continue; }
        if (!enBloqueEmpleado) continue;
        // Buscar fecha en línea
        const mf = linea.match(/\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](20\d{2}|\d{2}))?\b/);
        if (mf) {
          const d = Number(mf[1]), mo = Number(mf[2]);
          const y = mf[3] ? (mf[3].length === 2 ? 2000 + Number(mf[3]) : Number(mf[3])) : periodoBase.year;
          if (esFechaValida(y, mo, d)) {
            const resto = linea.replace(mf[0], '').trim();
            const parsed = parsearTurnosEnTexto(resto);
            if (parsed.turnos.length > 0) {
              for (const t of parsed.turnos) {
                turnosExtraidos.push({
                  fecha: `${y}-${pad2(mo)}-${pad2(d)}`,
                  entrada: t.entrada,
                  salida: t.salida,
                  esFranco: false,
                  extrasAntesMin: 0,
                  extrasDespuesMin: 0,
                  gerenteAutoriza: '',
                  textoOriginal: linea.trim(),
                  confianza: 0.85
                });
              }
            } else if (parsed.esFranco) {
              turnosExtraidos.push({
                fecha: `${y}-${pad2(mo)}-${pad2(d)}`,
                entrada: '',
                salida: '',
                esFranco: true,
                extrasAntesMin: 0,
                extrasDespuesMin: 0,
                gerenteAutoriza: '',
                textoOriginal: linea.trim(),
                confianza: 0.88
              });
            }
          }
        }
      }
    }

    // Deduplicar turnos idénticos
    const seen = new Set();
    const turnosFinales = turnosExtraidos.filter((t) => {
      const key = `${t.fecha}|${t.entrada}|${t.salida}|${t.esFranco}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.entrada || '').localeCompare(b.entrada || ''));

    if (mejorCoincidencia < 0.55) {
      return {
        esEscaneado: false,
        empleadoEncontrado: false,
        nombreDetectado: null,
        coincidencia: 0,
        turnos: [],
        empleadosDetectados: candidatos,
        textoCrudo: textoCompleto.trim(),
        advertencias: [
          `No encontramos "${nombreObjetivo}" en el texto del PDF. Elegí tu fila real de la lista detectada o conectá Gemini IA para tablas complejas.`
        ]
      };
    }

    if (turnosFinales.length === 0) {
      advertencias.push(
        `Encontramos a "${nombreDetectado}" en el PDF, pero el formato de columnas de esta planilla no permitió leer automáticamente los horarios. Revisá el "Texto extraído del PDF" abajo o conectá tu clave gratuita de Google Gemini IA para que lo interprete visualmente.`
      );
    }

    return {
      esEscaneado: false,
      empleadoEncontrado: true,
      nombreDetectado: nombreDetectado || nombreObjetivo,
      coincidencia: mejorCoincidencia,
      turnos: turnosFinales,
      empleadosDetectados: candidatos,
      textoCrudo: textoCompleto.trim(),
      motor: 'PDF.js (Lector local real)',
      advertencias
    };
  }

  // --- Extracción REAL con Google Gemini 2.5 Flash Vision API (Sección 9.3) ---
  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const idx = res.indexOf(',');
        resolve(idx >= 0 ? res.slice(idx + 1) : res);
      };
      reader.onerror = () => reject(new Error('No se pudo leer el archivo PDF.'));
      reader.readAsDataURL(file);
    });
  }

  async function extraerConGeminiApi(file, apiKey, nombreObjetivo, alias = [], mesSugerido = '2026-11') {
    const base64 = await fileToBase64(file);
    const aliasTexto = (alias && alias.length > 0) ? alias.join(', ') : '(ninguno)';
    const prompt =
      `Sos un asistente que transcribe planillas de horarios laborales de locales de comida rápida (como McDonald's) en Argentina. ` +
      `Te paso un PDF con la grilla de turnos de varios empleados. Buscá ÚNICAMENTE la fila o columna del empleado cuyo nombre coincide con «${nombreObjetivo}» o alguno de estos alias: ${aliasTexto}. ` +
      `Ignorá mayúsculas, tildes, orden apellido/nombre e iniciales. ` +
      `Para cada día asignado devolvé la fecha completa en formato AAAA-MM-DD (si la planilla solo muestra día o día de la semana, deducí mes y año usando el encabezado; si no hay encabezado usá ${mesSugerido}), ` +
      `la hora de entrada y de salida en formato HH:mm de 24 horas (por ejemplo «16 a 23.30» -> 16:00 y 23:30; «8-16» -> 08:00 y 16:00). ` +
      `Si un día tiene dos tramos (turno cortado), devolvé dos turnos con la misma fecha. Si el día figura como franco, libre, F, OFF o vacío, marcá esFranco=true con entrada="" y salida="". ` +
      `NO calcules cantidades de horas, NO clasifiques horas nocturnas ni feriados: solo transcribí. Copiá en textoOriginal el contenido literal de la celda. ` +
      `Indicá tu confianza de 0 a 1 por turno. Si no encontrás al empleado, devolvé empleadoEncontrado=false, turnos vacío y la lista real de nombres detectados en empleadosDetectados. Respondé solo con el JSON del esquema.`;

    const responseSchema = {
      type: 'OBJECT',
      properties: {
        empleadoEncontrado: { type: 'BOOLEAN' },
        nombreDetectado: { type: 'STRING' },
        coincidencia: { type: 'NUMBER' },
        turnos: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              fecha: { type: 'STRING' },
              entrada: { type: 'STRING' },
              salida: { type: 'STRING' },
              esFranco: { type: 'BOOLEAN' },
              textoOriginal: { type: 'STRING' },
              confianza: { type: 'NUMBER' }
            },
            required: ['fecha', 'esFranco', 'textoOriginal', 'confianza']
          }
        },
        empleadosDetectados: { type: 'ARRAY', items: { type: 'STRING' } },
        advertencias: { type: 'ARRAY', items: { type: 'STRING' } }
      },
      required: ['empleadoEncontrado', 'turnos', 'empleadosDetectados', 'advertencias']
    };

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
    const body = {
      contents: [
        {
          parts: [
            { inline_data: { mime_type: 'application/pdf', data: base64 } },
            { text: prompt }
          ]
        }
      ],
      generationConfig: {
        temperature: 0,
        responseMimeType: 'application/json',
        responseSchema
      }
    };

    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!resp.ok) {
      let msg = `Error HTTP ${resp.status}`;
      try {
        const errJson = await resp.json();
        msg = errJson?.error?.message || msg;
      } catch (_) {}
      throw new Error(`Gemini API rechazó la solicitud: ${msg}`);
    }

    const data = await resp.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error('502 IA_RESPUESTA_INVALIDA — Gemini devolvió una respuesta vacía.');
    }

    const parsed = JSON.parse(text);
    const turnosNorm = (parsed.turnos || []).map((t) => ({
      fecha: t.fecha,
      entrada: t.esFranco ? '' : (t.entrada || ''),
      salida: t.esFranco ? '' : (t.salida || ''),
      esFranco: !!t.esFranco,
      extrasAntesMin: 0,
      extrasDespuesMin: 0,
      gerenteAutoriza: '',
      textoOriginal: t.textoOriginal || '',
      confianza: typeof t.confianza === 'number' ? t.confianza : 0.9
    }));

    return {
      esEscaneado: false,
      empleadoEncontrado: !!parsed.empleadoEncontrado,
      nombreDetectado: parsed.nombreDetectado || nombreObjetivo,
      coincidencia: typeof parsed.coincidencia === 'number' ? parsed.coincidencia : 0.95,
      turnos: turnosNorm,
      empleadosDetectados: parsed.empleadosDetectados || [],
      textoCrudo: '',
      motor: 'Google Gemini 2.5 Flash (IA Real)',
      advertencias: parsed.advertencias || []
    };
  }

  global.SIGCHPdfReader = {
    extraerConPdfJs,
    extraerConGeminiApi,
    parsearTurnosEnTexto,
    parsearFechaColumna,
    detectarColumnasFecha,
    detectarPeriodoBase,
    puntuarCoincidenciaNombre
  };
})(window);
