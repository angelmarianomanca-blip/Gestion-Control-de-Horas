/* ==========================================================================
   SIGCH v1.0 — Motor de Dominio CCT N.º 329/2000 (Rama Servicios Rápidos)
   Aritmética exacta en centavos, puntos básicos y centésimas de hora.
   ========================================================================== */

(function (global) {
  'use strict';

  // --- Utilidades de redondeo y conversión exacta ---
  function roundHalfUp(numerador, denominador) {
    if (denominador === 0) return 0;
    if (numerador < 0) {
      return -Math.floor((-numerador * 2 + denominador) / (2 * denominador));
    }
    return Math.floor((numerador * 2 + denominador) / (2 * denominador));
  }

  function minutosACentesimas(minutos) {
    return Math.round((minutos * 100) / 60);
  }

  function parseHoraAMinutos(hhmm) {
    if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null;
    const [h, m] = hhmm.split(':').map(Number);
    if (h < 0 || h > 23 || m < 0 || m > 59) return null;
    return h * 60 + m;
  }

  function minutosAHora(totalMin) {
    const norm = ((Math.round(totalMin) % 1440) + 1440) % 1440;
    const h = String(Math.floor(norm / 60)).padStart(2, '0');
    const m = String(norm % 60).padStart(2, '0');
    return `${h}:${m}`;
  }

  // Calcula la franja real efectiva a partir de la franja de planilla + minutos por entrar antes / quedarse después
  function calcularFranjaRealConExtras(planillaInicio, planillaFin, extrasAntesMin = 0, extrasDespuesMin = 0) {
    const pIni = parseHoraAMinutos(planillaInicio);
    const pFin = parseHoraAMinutos(planillaFin);
    if (pIni === null || pFin === null) {
      return { inicio: planillaInicio, fin: planillaFin };
    }
    const antes = Math.max(0, Number(extrasAntesMin) || 0);
    const despues = Math.max(0, Number(extrasDespuesMin) || 0);
    return {
      inicio: minutosAHora(pIni - antes),
      fin: minutosAHora(pFin + despues)
    };
  }

  // Categorías principales de McDonald's (CCT 329/2000 — Rama Servicios Rápidos)
  const CATEGORIAS_MCDONALDS = [
    { codigo: 28, nombreCorto: 'Empleado Principiante (Principal)', etiqueta: 'Empleado Principal / Principiante', descripcion: 'Cód. 28 · Ingreso / Principal' },
    { codigo: 29, nombreCorto: 'Empleado A', etiqueta: 'Empleado A', descripcion: 'Cód. 29 · Categoría A' },
    { codigo: 30, nombreCorto: 'Empleado B', etiqueta: 'Empleado B', descripcion: 'Cód. 30 · Categoría B' }
  ];

  function sumarDiasISO(fechaISO, dias) {
    const [y, m, d] = fechaISO.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + dias));
    const yy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  }

  function diaSemanaNumero(fechaISO) {
    const [y, m, d] = fechaISO.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=dom..6=sáb
  }

  const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const DIAS_CORTO = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const MESES = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  function nombreDiaSemana(fechaISO) {
    return DIAS_SEMANA[diaSemanaNumero(fechaISO)];
  }

  function diasEnMes(periodo) {
    const [y, m] = periodo.split('-').map(Number);
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }

  // --- Formateadores oficiales (Sección 8 y 10.6) ---
  function formatearPesos(centavos) {
    const neg = centavos < 0;
    const abs = Math.abs(Math.round(centavos));
    const pesos = Math.floor(abs / 100);
    const cts = String(abs % 100).padStart(2, '0');
    const miles = pesos.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${neg ? '-' : ''}$ ${miles},${cts}`;
  }

  function formatearHoras(centesimas) {
    const neg = centesimas < 0;
    const abs = Math.abs(Math.round(centesimas));
    const ent = Math.floor(abs / 100);
    const dec = String(abs % 100).padStart(2, '0');
    return `${neg ? '-' : ''}${ent},${dec} h`;
  }

  function formatearMinutos(minutos) {
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    if (h === 0) return `${m} min`;
    if (m === 0) return `${h} h`;
    return `${h} h ${m} min`;
  }

  function formatearFecha(fechaISO) {
    if (!fechaISO || !/^\d{4}-\d{2}-\d{2}$/.test(fechaISO)) return '—';
    const [y, m, d] = fechaISO.split('-');
    return `${d}/${m}/${y}`;
  }

  function formatearPeriodo(periodo, tipo) {
    if (!periodo) return '—';
    const [y, m] = periodo.split('-').map(Number);
    const base = `${MESES[m - 1]} ${y}`;
    if (tipo === 'q1') return `${base} — 1.ª quincena`;
    if (tipo === 'q2') return `${base} — 2.ª quincena`;
    if (tipo === 'mensual') return `${base} — Mensual`;
    return base;
  }

  function formatearPorcentajeBp(bp) {
    const val = (bp / 100).toFixed(bp % 100 === 0 ? 0 : 2).replace('.', ',');
    return `${val} %`;
  }

  function validarCuil(cuil) {
    if (!cuil || cuil.trim() === '') return true;
    const digits = cuil.replace(/\D/g, '');
    if (digits.length !== 11) return false;
    const mult = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
    let sum = 0;
    for (let i = 0; i < 10; i++) sum += Number(digits[i]) * mult[i];
    const mod = 11 - (sum % 11);
    const verif = mod === 11 ? 0 : mod === 10 ? 9 : mod;
    return verif === Number(digits[10]);
  }

  function formatearCuil(cuil) {
    if (!cuil) return 'No informado';
    const d = cuil.replace(/\D/g, '');
    if (d.length !== 11) return cuil;
    return `${d.slice(0, 2)}-${d.slice(2, 10)}-${d.slice(10)}`;
  }

  // --- Conversión de importe a letras (pesos argentinos) ---
  function numeroALetrasPesos(centavos) {
    const entero = Math.floor(Math.abs(centavos) / 100);
    if (entero === 0) return 'CERO';
    const unidades = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
    const especiales = ['DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE'];
    const decenas = ['', 'DIEZ', 'VEINTE', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
    const centenas = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];

    function menor1000(n) {
      if (n === 0) return '';
      if (n === 100) return 'CIEN';
      let out = '';
      const c = Math.floor(n / 100);
      const r = n % 100;
      if (c > 0) out += centenas[c] + (r > 0 ? ' ' : '');
      if (r >= 10 && r <= 19) {
        out += especiales[r - 10];
      } else if (r >= 21 && r <= 29) {
        out += 'VEINTI' + (r === 21 ? 'ÚN' : unidades[r - 20]);
      } else {
        const d = Math.floor(r / 10);
        const u = r % 10;
        if (d > 0) out += decenas[d] + (u > 0 ? ' Y ' : '');
        if (u > 0) out += unidades[u];
      }
      return out.trim();
    }

    const millones = Math.floor(entero / 1000000);
    const miles = Math.floor((entero % 1000000) / 1000);
    const resto = entero % 1000;
    const partes = [];
    if (millones > 0) {
      partes.push(millones === 1 ? 'UN MILLÓN' : `${menor1000(millones)} MILLONES`);
    }
    if (miles > 0) {
      partes.push(miles === 1 ? 'MIL' : `${menor1000(miles)} MIL`);
    }
    if (resto > 0) {
      let rStr = menor1000(resto);
      if (rStr.endsWith('UN')) rStr = rStr.slice(0, -2) + 'UNO';
      partes.push(rStr);
    }
    return partes.join(' ').trim();
  }

  // --- Regla 6.3.3: Día del Gremio (Art. 62 CCT 329/2000) ---
  function calcularDiaDelGremio(anio) {
    const base = `${anio}-01-12`;
    const dow = diaSemanaNumero(base);
    let fecha = base;
    if (dow === 5) fecha = `${anio}-01-15`; // viernes -> lunes siguiente
    else if (dow === 6) fecha = `${anio}-01-14`; // sábado -> lunes siguiente
    else if (dow === 0) fecha = `${anio}-01-13`; // domingo -> lunes siguiente
    return {
      id: `gremio-${anio}`,
      fecha,
      nombre: 'Día del Gremio Pasteleros (Art. 62 CCT 329/2000)',
      tipo: 'gremio',
      aplicaRecargo: true,
      activo: true,
      calculado: true
    };
  }

  function obtenerFeriadosConGremio(feriados, anio) {
    const filtrados = feriados.filter((f) => f.fecha.startsWith(`${anio}-`));
    const gremio = calcularDiaDelGremio(anio);
    const existeGremio = filtrados.some((f) => f.tipo === 'gremio' || f.fecha === gremio.fecha);
    const list = existeGremio ? [...filtrados] : [gremio, ...filtrados];
    return list.sort((a, b) => a.fecha.localeCompare(b.fecha));
  }

  function esFechaFeriadoConRecargo(fechaISO, feriados) {
    const anio = Number(fechaISO.slice(0, 4));
    const todos = obtenerFeriadosConGremio(feriados, anio);
    const found = todos.find((f) => f.fecha === fechaISO && f.activo);
    if (!found) return { esFeriado: false, aplicaRecargo: false, nombre: null };
    return { esFeriado: true, aplicaRecargo: !!found.aplicaRecargo, nombre: found.nombre };
  }

  // --- Regla 6.4.6 / RF-P2: Antigüedad ---
  function calcularAntiguedad(fechaIngreso, periodoAAAA_MM, pctPorAnio = 100, aniosMinimos = 2) {
    if (!fechaIngreso || !periodoAAAA_MM) {
      return { aniosCumplidos: 0, porcentajeBp: 0, proximoSaltoFecha: null, diasHastaProximoSalto: null };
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

    // Calcular próximo salto
    const proximoAnioSalto = anios < aniosMinimos ? iy + aniosMinimos : iy + anios + 1;
    const proximoSaltoFecha = `${proximoAnioSalto}-${String(im).padStart(2, '0')}-${String(id).padStart(2, '0')}`;
    const hoyRef = new Date(Date.UTC(py, pm - 1, Math.min(15, ultimoDiaMes)));
    const saltoDate = new Date(Date.UTC(proximoAnioSalto, im - 1, id));
    const diasHastaProximoSalto = Math.round((saltoDate - hoyRef) / (1000 * 60 * 60 * 24));

    return { aniosCumplidos: anios, porcentajeBp, proximoSaltoFecha, diasHastaProximoSalto };
  }

  // --- Regla 6.3: clasificarJornada() (Función pura única) ---
  function interseccionIntervalos(a1, a2, b1, b2) {
    const start = Math.max(a1, b1);
    const end = Math.min(a2, b2);
    return Math.max(0, end - start);
  }

  function clasificarJornada(entrada, feriados) {
    const {
      fecha,
      tipo = 'trabajada',
      inicio = null,
      fin = null,
      programadoInicio = null,
      programadoFin = null,
      extrasAntesMin = 0,
      extrasDespuesMin = 0,
      gerenteAutoriza = '',
      minutosAdicionales = null,
      adicionalesManual = false
    } = entrada;

    const infoFerDia0 = esFechaFeriadoConRecargo(fecha, feriados);

    if (tipo !== 'trabajada') {
      return {
        fecha,
        diaSemana: nombreDiaSemana(fecha),
        tipo,
        inicio: null,
        fin: null,
        cruzaMedianoche: false,
        extrasAntesMin: 0,
        extrasDespuesMin: 0,
        gerenteAutoriza: '',
        minutosTotales: 0,
        minutosNocturnos: 0,
        minutosFeriado: 0,
        minutosAdicionales: 0,
        minutosAdicionalesFeriado: 0,
        centesimasTotales: 0,
        centesimasNocturnas: 0,
        centesimasFeriado: 0,
        centesimasAdicionales: 0,
        incumplida: false,
        esFeriado: infoFerDia0.esFeriado,
        nombreFeriado: infoFerDia0.nombre
      };
    }

    const minIni = parseHoraAMinutos(inicio);
    const minFinRaw = parseHoraAMinutos(fin);
    if (minIni === null || minFinRaw === null) {
      throw new Error('Horario inválido: usá formato HH:mm.');
    }
    const cruzaMedianoche = minFinRaw <= minIni;
    const minFin = cruzaMedianoche ? minFinRaw + 1440 : minFinRaw;
    const minutosTotales = minFin - minIni;

    if (minutosTotales < 1 || minutosTotales > 960) {
      throw new Error('La jornada debe durar entre 1 minuto y 16 horas.');
    }

    // Ventanas nocturnas: [-180, 360) (21:00 día-1 a 06:00 día0), [1260, 1800) (21:00 día0 a 06:00 día+1)
    let minutosNocturnos = 0;
    minutosNocturnos += interseccionIntervalos(minIni, minFin, 0, 360);
    minutosNocturnos += interseccionIntervalos(minIni, minFin, 1260, 1800);
    minutosNocturnos += interseccionIntervalos(minIni, minFin, 2700, 3240);

    // Feriados: tramo en día 0 [0, 1440) y día +1 [1440, 2880)
    const fechaSig = sumarDiasISO(fecha, 1);
    const infoFerDia1 = esFechaFeriadoConRecargo(fechaSig, feriados);
    let minutosFeriado = 0;
    if (infoFerDia0.aplicaRecargo) {
      minutosFeriado += interseccionIntervalos(minIni, minFin, 0, 1440);
    }
    if (infoFerDia1.aplicaRecargo) {
      minutosFeriado += interseccionIntervalos(minIni, minFin, 1440, 2880);
    }

    // Programado e incumplimiento
    let minutosProgramados = null;
    if (programadoInicio && programadoFin) {
      const pIni = parseHoraAMinutos(programadoInicio);
      const pFinRaw = parseHoraAMinutos(programadoFin);
      if (pIni !== null && pFinRaw !== null) {
        const pFin = pFinRaw <= pIni ? pFinRaw + 1440 : pFinRaw;
        minutosProgramados = pFin - pIni;
      }
    }

    const incumplida = minutosProgramados !== null && minutosTotales < minutosProgramados;

    const extAntes = Math.max(0, Number(extrasAntesMin) || 0);
    const extDesp = Math.max(0, Number(extrasDespuesMin) || 0);
    const sumaExtDesglosada = extAntes + extDesp;

    let minAdic = 0;
    if (adicionalesManual && minutosAdicionales !== null && minutosAdicionales !== undefined) {
      minAdic = Math.max(0, Math.min(minutosTotales, Number(minutosAdicionales)));
    } else if (sumaExtDesglosada > 0) {
      minAdic = Math.max(0, Math.min(minutosTotales, sumaExtDesglosada));
    } else if (minutosProgramados !== null) {
      minAdic = Math.max(0, minutosTotales - minutosProgramados);
    } else if (minutosAdicionales !== null && minutosAdicionales !== undefined) {
      minAdic = Math.max(0, Math.min(minutosTotales, Number(minutosAdicionales)));
    }

    const esDomingoOFeriado = diaSemanaNumero(fecha) === 0 || infoFerDia0.aplicaRecargo;

    return {
      fecha,
      diaSemana: nombreDiaSemana(fecha),
      tipo,
      inicio,
      fin,
      cruzaMedianoche,
      extrasAntesMin: extAntes,
      extrasDespuesMin: extDesp,
      gerenteAutoriza: (gerenteAutoriza || '').trim(),
      minutosTotales,
      minutosNocturnos,
      minutosFeriado,
      minutosAdicionales: minAdic,
      esAdicionalAl100: esDomingoOFeriado,
      centesimasTotales: minutosACentesimas(minutosTotales),
      centesimasNocturnas: minutosACentesimas(minutosNocturnos),
      centesimasFeriado: minutosACentesimas(minutosFeriado),
      centesimasAdicionales: minutosACentesimas(minAdic),
      incumplida,
      esFeriado: infoFerDia0.esFeriado || (minutosFeriado > 0 && infoFerDia1.esFeriado),
      nombreFeriado: infoFerDia0.nombre || (minutosFeriado > 0 ? infoFerDia1.nombre : null)
    };
  }

  // --- Resolución de escala vigente (Regla 6.1.5) ---
  function resolverEscalaVigente(escalas, periodo) {
    const activas = escalas
      .filter((e) => e.activa && e.vigenciaDesde <= periodo)
      .sort((a, b) => b.vigenciaDesde.localeCompare(a.vigenciaDesde));
    return activas[0] || null;
  }

  function buscarFilaPuesto(escala, codigoPuesto) {
    if (!escala) return null;
    for (const fila of escala.filas) {
      const puesto = fila.puestos.find((p) => Number(p.codigo) === Number(codigoPuesto));
      if (puesto) return { fila, puesto };
    }
    return null;
  }

  // --- Estimación diaria para la barra mensual (Sección 6.4 final) ---
  function calcularImporteEstimadoDia(clasificada, escala, perfil, periodo) {
    if (!clasificada || clasificada.tipo !== 'trabajada' || !escala || !perfil) return 0;
    const encontrado = buscarFilaPuesto(escala, perfil.codigoPuesto);
    if (!encontrado) return 0;
    const { fila } = encontrado;
    const p = escala.parametros;
    const ant = calcularAntiguedad(perfil.fechaIngreso, periodo, p.pctAntiguedadPorAnio, p.aniosMinimosAntiguedad);

    const cod1 = roundHalfUp(clasificada.centesimasTotales * fila.valorHora, 100);
    const cod2 = roundHalfUp(clasificada.centesimasNocturnas * p.adicNocturnoHora, 100);
    const cod32 = roundHalfUp(cod2 * p.pctRecargoNocturno, 10000);
    const cod40 = roundHalfUp(clasificada.centesimasFeriado * fila.valorHora * p.pctRecargoFeriado, 1000000);
    const pctAdic = clasificada.esAdicionalAl100 ? p.pctRecargoHoraAdicionalFeriado : p.pctRecargoHoraAdicional;
    const cod45 = roundHalfUp(clasificada.centesimasAdicionales * fila.valorHora * pctAdic, 1000000);
    const cod95 = roundHalfUp((cod1 + cod2 + cod32 + cod40 + cod45) * ant.porcentajeBp, 10000);
    const cod424 = roundHalfUp(clasificada.centesimasTotales * fila.noRemHora, 100);
    const cod430 = roundHalfUp(clasificada.centesimasNocturnas * p.adicNocturnoNoRemHora, 100);

    return cod1 + cod2 + cod32 + cod40 + cod45 + cod95 + cod424 + cod430;
  }

  // --- Regla 6.4: calcularLiquidacion() (Función pura única — Exacta al centavo) ---
  function calcularLiquidacion({
    periodo,
    tipo, // 'q1' | 'q2' | 'mensual'
    centesimasTotales,
    centesimasNocturnas = 0,
    centesimasFeriado = 0,
    centesimasAdicionales50 = 0,
    centesimasAdicionales100 = 0,
    jornadasTrabajadas = 0,
    minutosTotales = 0,
    escala,
    perfil,
    presentismoModo = 'auto', // 'auto' | 'si' | 'no'
    tieneInasistenciaOIncumplidaMes = false,
    motivoPerdidaPresentismo = null,
    baseRemunerativaQ1ParaPresentismo = 0
  }) {
    const encontrado = buscarFilaPuesto(escala, perfil.codigoPuesto);
    if (!encontrado) {
      throw new Error(`No se encontró el puesto ${perfil.codigoPuesto} en la escala ${escala.nombre}.`);
    }
    const { fila, puesto } = encontrado;
    const p = escala.parametros;
    const ant = calcularAntiguedad(perfil.fechaIngreso, periodo, p.pctAntiguedadPorAnio, p.aniosMinimosAntiguedad);

    // 1. Cód. 1 — HS BASICAS NORMALES
    const cod1 = roundHalfUp(centesimasTotales * fila.valorHora, 100);
    // 2. Cód. 2 — ADIC. NOCTURNO
    const cod2 = roundHalfUp(centesimasNocturnas * p.adicNocturnoHora, 100);
    // 3. Cód. 32 — RECARGO HRS NOCT
    const cod32 = roundHalfUp(cod2 * p.pctRecargoNocturno, 10000);
    // 4. Cód. 40 — RECARGO FERIADO ART. 63
    const cod40 = roundHalfUp(centesimasFeriado * fila.valorHora * p.pctRecargoFeriado, 1000000);
    // 5. Cód. 45 — RECARGO HS ADICIONALES
    const cod45_50 = roundHalfUp(centesimasAdicionales50 * fila.valorHora * p.pctRecargoHoraAdicional, 1000000);
    const cod45_100 = roundHalfUp(centesimasAdicionales100 * fila.valorHora * p.pctRecargoHoraAdicionalFeriado, 1000000);
    const cod45 = cod45_50 + cod45_100;

    // 6. Cód. 95 — ADICIONAL ANTIGUEDAD
    const baseAntiguedad = cod1 + cod2 + cod32 + cod40 + cod45;
    const cod95 = roundHalfUp(baseAntiguedad * ant.porcentajeBp, 10000);

    // 7. Cód. 50 — PREMIO CONCURRENCIA ART. 50 (Presentismo)
    let presentismoAplicado = false;
    let motivoSinPresentismo = null;
    let basePresentismo = 0;
    let cod50 = 0;

    if (tipo === 'q1') {
      presentismoAplicado = false;
      motivoSinPresentismo = 'El presentismo se liquida al cierre mensual / 2.ª quincena.';
    } else {
      if (presentismoModo === 'no') {
        presentismoAplicado = false;
        motivoSinPresentismo = 'Desactivado manualmente por el usuario.';
      } else if (presentismoModo === 'si') {
        presentismoAplicado = true;
      } else {
        // auto
        if (tieneInasistenciaOIncumplidaMes) {
          presentismoAplicado = false;
          motivoSinPresentismo = motivoPerdidaPresentismo || 'Se registraron ausencias o jornadas incumplidas en el mes.';
        } else {
          presentismoAplicado = true;
        }
      }

      if (presentismoAplicado) {
        const baseActual = cod1 + cod2 + cod32 + cod40 + cod45 + cod95;
        basePresentismo = tipo === 'q2' ? baseActual + baseRemunerativaQ1ParaPresentismo : baseActual;
        cod50 = roundHalfUp(basePresentismo * p.pctPresentismo, 10000);
      }
    }

    // 8. Total remunerativo
    const totalRemunerativo = cod1 + cod2 + cod32 + cod40 + cod45 + cod95 + cod50;

    // 9. Cód. 424 — ASIGNACION EXTRA NO REM
    const cod424 = roundHalfUp(centesimasTotales * fila.noRemHora, 100);
    // 10. Cód. 430 — AD. HS NOCT. NO REM
    const cod430 = roundHalfUp(centesimasNocturnas * p.adicNocturnoNoRemHora, 100);
    // 11. Subtotal no remunerativo y base sindical
    const subtotalNoRemunerativo = cod424 + cod430;
    const baseSindical = totalRemunerativo + subtotalNoRemunerativo;

    // 12. Retenciones
    const cod200 = roundHalfUp(totalRemunerativo * p.pctJubilacion, 10000);
    const cod201 = roundHalfUp(totalRemunerativo * p.pctLey19032, 10000);
    const cod203 = roundHalfUp(baseSindical * p.pctSindical, 10000);

    // 13. Cód. 210 — OBRA SOCIAL (Art. 92 ter LCT — base jornada completa)
    const aplicaObraSocial = tipo === 'mensual' || tipo === (p.obraSocialEnQuincena || 'q2');
    const baseObraSocial = fila.baseObraSocialMensual || fila.basicoMensual;
    const cod210 = aplicaObraSocial ? roundHalfUp(baseObraSocial * p.pctObraSocial, 10000) : 0;

    const totalRetenciones = cod200 + cod201 + cod203 + cod210;

    // 14. Redondeo al peso entero superior
    const netoSinRedondeo = baseSindical - totalRetenciones;
    const mod100 = ((netoSinRedondeo % 100) + 100) % 100;
    const cod999 = (100 - mod100) % 100;

    const totalNoRemunerativo = subtotalNoRemunerativo + cod999;
    const totalBruto = totalRemunerativo + totalNoRemunerativo;
    const neto = netoSinRedondeo + cod999;

    const conceptos = [
      { codigo: 1, descripcion: 'HS BASICAS NORMALES', tipo: 'remunerativo', unidades: centesimasTotales, valorUnitario: fila.valorHora, porcentajeBp: null, base: null, importe: cod1, orden: 1 },
      { codigo: 2, descripcion: 'ADIC. NOCTURNO', tipo: 'remunerativo', unidades: centesimasNocturnas, valorUnitario: p.adicNocturnoHora, porcentajeBp: null, base: null, importe: cod2, orden: 2 },
      { codigo: 32, descripcion: 'RECARGO HRS NOCT', tipo: 'remunerativo', unidades: null, valorUnitario: null, porcentajeBp: p.pctRecargoNocturno, base: cod2, importe: cod32, orden: 3 },
      { codigo: 40, descripcion: 'RECARGO FERIADO ART. 63', tipo: 'remunerativo', unidades: centesimasFeriado, valorUnitario: fila.valorHora, porcentajeBp: p.pctRecargoFeriado, base: null, importe: cod40, orden: 4 },
      { codigo: 45, descripcion: 'RECARGO HS ADICIONALES', tipo: 'remunerativo', unidades: centesimasAdicionales50 + centesimasAdicionales100, valorUnitario: fila.valorHora, porcentajeBp: centesimasAdicionales100 > 0 ? p.pctRecargoHoraAdicionalFeriado : p.pctRecargoHoraAdicional, base: null, importe: cod45, orden: 5 },
      { codigo: 95, descripcion: 'ADICIONAL ANTIGUEDAD', tipo: 'remunerativo', unidades: null, valorUnitario: null, porcentajeBp: ant.porcentajeBp, base: baseAntiguedad, importe: cod95, orden: 6 },
      { codigo: 50, descripcion: 'PREMIO CONCURRENCIA ART. 50', tipo: 'remunerativo', unidades: null, valorUnitario: null, porcentajeBp: p.pctPresentismo, base: basePresentismo, importe: cod50, orden: 7 },
      { codigo: 424, descripcion: 'ASIGNACION EXTRA NO REM', tipo: 'no_remunerativo', unidades: centesimasTotales, valorUnitario: fila.noRemHora, porcentajeBp: null, base: null, importe: cod424, orden: 8 },
      { codigo: 430, descripcion: 'AD. HS NOCT. NO REM', tipo: 'no_remunerativo', unidades: centesimasNocturnas, valorUnitario: p.adicNocturnoNoRemHora, porcentajeBp: null, base: null, importe: cod430, orden: 9 },
      { codigo: 200, descripcion: 'JUBILACION', tipo: 'retencion', unidades: null, valorUnitario: null, porcentajeBp: p.pctJubilacion, base: totalRemunerativo, importe: cod200, orden: 10 },
      { codigo: 201, descripcion: 'LEY 19.032', tipo: 'retencion', unidades: null, valorUnitario: null, porcentajeBp: p.pctLey19032, base: totalRemunerativo, importe: cod201, orden: 11 },
      { codigo: 203, descripcion: 'APORTE SINDICAL', tipo: 'retencion', unidades: null, valorUnitario: null, porcentajeBp: p.pctSindical, base: baseSindical, importe: cod203, orden: 12 },
      {
        codigo: 210,
        descripcion: perfil.jornada === 'parcial' ? 'OBRA SOCIAL (Art. 92 ter — jornada completa)' : 'OBRA SOCIAL',
        tipo: 'retencion',
        unidades: null,
        valorUnitario: null,
        porcentajeBp: p.pctObraSocial,
        base: baseObraSocial,
        importe: cod210,
        orden: 13
      },
      { codigo: 999, descripcion: 'Redondeo', tipo: 'redondeo', unidades: null, valorUnitario: null, porcentajeBp: null, base: null, importe: cod999, orden: 14 }
    ];

    return {
      periodo,
      tipo,
      presentismoModo,
      presentismoAplicado,
      motivoSinPresentismo,
      escala: { id: escala.id, nombre: escala.nombre, vigenciaDesde: escala.vigenciaDesde },
      empleado: {
        nombrePlanilla: perfil.nombrePlanilla,
        legajo: perfil.legajo,
        cuil: perfil.cuil,
        puesto: { codigo: puesto.codigo, nombre: puesto.nombre },
        fechaIngreso: perfil.fechaIngreso,
        antiguedadAnios: ant.aniosCumplidos,
        antiguedadPctBp: ant.porcentajeBp,
        jornada: perfil.jornada,
        obraSocial: perfil.obraSocial
      },
      resumenHoras: {
        jornadasTrabajadas,
        minutosTotales,
        centesimasTotales,
        centesimasNocturnas,
        centesimasFeriado,
        centesimasAdicionales: centesimasAdicionales50 + centesimasAdicionales100
      },
      baseRemunerativaSinPresentismo: cod1 + cod2 + cod32 + cod40 + cod45 + cod95,
      conceptos,
      totales: {
        remunerativo: totalRemunerativo,
        subtotalNoRemunerativo,
        redondeo: cod999,
        noRemunerativo: totalNoRemunerativo,
        bruto: totalBruto,
        retenciones: totalRetenciones,
        neto,
        netoEnLetras: numeroALetrasPesos(neto)
      }
    };
  }

  // --- Escalas oficiales (Sección 12.3) ---
  const PARAMETROS_BASE = {
    nocturnoDesde: '21:00',
    nocturnoHasta: '06:00',
    pctRecargoNocturno: 1333,
    pctAntiguedadPorAnio: 100,
    aniosMinimosAntiguedad: 2,
    pctPresentismo: 1400,
    pctRecargoFeriado: 15000,
    pctRecargoHoraAdicional: 5000,
    pctRecargoHoraAdicionalFeriado: 10000,
    pctJubilacion: 1100,
    pctLey19032: 300,
    pctSindical: 300,
    pctObraSocial: 300,
    obraSocialEnQuincena: 'q2'
  };

  // Escala oficial Noviembre 2026 (16 filas exactas)
  const FILAS_NOV_2026 = [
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

  // Escala Octubre 2026 (coherente con Noviembre y exacta en Empleado B código 30)
  const RATIO_OCT_BASICO = 122389200 / 131449900; // ~0.931071
  const RATIO_OCT_NOREM = 9060700 / 122389200; // 7.403%
  const FILAS_OCT_2026 = FILAS_NOV_2026.map((f) => {
    if (f.puestos.some((p) => p.codigo === 30)) {
      return {
        orden: f.orden,
        puestos: f.puestos.map((p) => ({ ...p })),
        basicoMensual: 122389200,
        noRemMensual: 9060700,
        valorHora: 644312,
        noRemHora: 47679,
        baseObraSocialMensual: 131449900
      };
    }
    const basicoMensual = Math.round((f.basicoMensual * RATIO_OCT_BASICO) / 100) * 100;
    const noRemMensual = Math.round((basicoMensual * RATIO_OCT_NOREM) / 100) * 100;
    const valorHora = Math.round(basicoMensual / 190);
    const noRemHora = Math.round(noRemMensual / 190);
    return {
      orden: f.orden,
      puestos: f.puestos.map((p) => ({ ...p })),
      basicoMensual,
      noRemMensual,
      valorHora,
      noRemHora,
      baseObraSocialMensual: f.basicoMensual
    };
  });

  // Feriados Argentina 2026 y 2027
  const FERIADOS_INICIALES = [
    { id: 1, fecha: '2026-01-01', nombre: 'Año Nuevo', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 2, fecha: '2026-01-12', nombre: 'Día del Gremio Pasteleros (Art. 62)', tipo: 'gremio', aplicaRecargo: true, activo: true },
    { id: 3, fecha: '2026-02-16', nombre: 'Carnaval (Lunes)', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 4, fecha: '2026-02-17', nombre: 'Carnaval (Martes)', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 5, fecha: '2026-03-24', nombre: 'Día Nacional de la Memoria por la Verdad y la Justicia', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 6, fecha: '2026-04-02', nombre: 'Día del Veterano y de los Caídos en la Guerra de Malvinas', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 7, fecha: '2026-04-03', nombre: 'Viernes Santo', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 8, fecha: '2026-05-01', nombre: 'Día del Trabajador', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 9, fecha: '2026-05-25', nombre: 'Día de la Revolución de Mayo', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 10, fecha: '2026-06-15', nombre: 'Paso a la Inmortalidad del Gral. Martín Miguel de Güemes', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 11, fecha: '2026-06-20', nombre: 'Paso a la Inmortalidad del Gral. Manuel Belgrano', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 12, fecha: '2026-07-09', nombre: 'Día de la Independencia', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 13, fecha: '2026-08-17', nombre: 'Paso a la Inmortalidad del Gral. José de San Martín', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 14, fecha: '2026-10-12', nombre: 'Día del Respeto a la Diversidad Cultural', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 15, fecha: '2026-11-23', nombre: 'Día de la Soberanía Nacional', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 16, fecha: '2026-12-08', nombre: 'Inmaculada Concepción de María', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 17, fecha: '2026-12-25', nombre: 'Navidad', tipo: 'nacional', aplicaRecargo: true, activo: true },
    // 2027
    { id: 18, fecha: '2027-01-01', nombre: 'Año Nuevo', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 19, fecha: '2027-02-08', nombre: 'Carnaval (Lunes)', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 20, fecha: '2027-02-09', nombre: 'Carnaval (Martes)', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 21, fecha: '2027-03-24', nombre: 'Día Nacional de la Memoria por la Verdad y la Justicia', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 22, fecha: '2027-03-26', nombre: 'Viernes Santo', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 23, fecha: '2027-04-02', nombre: 'Día del Veterano y de los Caídos en Malvinas', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 24, fecha: '2027-05-01', nombre: 'Día del Trabajador', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 25, fecha: '2027-05-25', nombre: 'Día de la Revolución de Mayo', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 26, fecha: '2027-07-09', nombre: 'Día de la Independencia', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 27, fecha: '2027-11-22', nombre: 'Día de la Soberanía Nacional', tipo: 'nacional', aplicaRecargo: true, activo: true },
    { id: 28, fecha: '2027-12-25', nombre: 'Navidad', tipo: 'nacional', aplicaRecargo: true, activo: true }
  ];

  // --- Generador de Estado Inicial Completo (Seed Idempotente, Sección 12.3) ---
  function crearEstadoInicial() {
    const usuarios = [
      {
        id: 1,
        nombre: 'Administrador SIGCH',
        email: 'admin@sigch.test',
        rol: 'admin',
        activo: true,
        passwordDemo: 'Admin1234!',
        createdAt: '2026-10-01T09:00:00Z'
      },
      {
        id: 2,
        nombre: 'Trabajador Demo',
        email: 'trabajador@sigch.test',
        rol: 'trabajador',
        activo: true,
        passwordDemo: 'Trabajador1234!',
        createdAt: '2026-10-01T09:05:00Z'
      },
      {
        id: 3,
        nombre: 'Lucía Fernández',
        email: 'lucia.fernandez@sigch.test',
        rol: 'trabajador',
        activo: true,
        passwordDemo: 'Trabajador1234!',
        createdAt: '2026-10-05T14:20:00Z'
      }
    ];

    const perfiles = {
      1: {
        usuarioId: 1,
        nombrePlanilla: 'ADMIN, SISTEMA',
        aliasPlanilla: ['Admin', 'S. Admin'],
        legajo: '0001',
        cuil: '20-30123456-7',
        codigoPuesto: 26,
        fechaIngreso: '2020-03-01',
        jornada: 'completa',
        obraSocial: 'OS PASTELEROS'
      },
      2: {
        usuarioId: 2,
        nombrePlanilla: 'DEMO, TRABAJADOR',
        aliasPlanilla: ['Trabajador Demo', 'T. Demo'],
        legajo: '1988',
        cuil: '',
        codigoPuesto: 30,
        fechaIngreso: '2022-02-01',
        jornada: 'parcial',
        obraSocial: 'OS PERSONAL MOSAISTA'
      },
      3: {
        usuarioId: 3,
        nombrePlanilla: 'FERNANDEZ, LUCIA',
        aliasPlanilla: ['L. Fernandez'],
        legajo: '2041',
        cuil: '',
        codigoPuesto: 16,
        fechaIngreso: '2024-06-01',
        jornada: 'completa',
        obraSocial: 'OS PASTELEROS'
      }
    };

    const escalas = [
      {
        id: 1,
        nombre: 'Escala Octubre 2026 — Servicios Rápidos',
        convenio: '329/2000',
        rama: 'Servicios Rápidos',
        vigenciaDesde: '2026-10',
        origen: 'seed',
        parcial: false,
        activa: true,
        creadoPor: 'Administrador SIGCH',
        createdAt: '2026-10-01T09:10:00Z',
        parametros: {
          ...PARAMETROS_BASE,
          adicNocturnoHora: 68560,
          adicNocturnoNoRemHora: 5073
        },
        filas: FILAS_OCT_2026
      },
      {
        id: 2,
        nombre: 'Escala Oficial Noviembre 2026 — Servicios Rápidos',
        convenio: '329/2000',
        rama: 'Servicios Rápidos',
        vigenciaDesde: '2026-11',
        origen: 'seed',
        parcial: false,
        activa: true,
        creadoPor: 'Administrador SIGCH',
        createdAt: '2026-11-01T08:00:00Z',
        parametros: {
          ...PARAMETROS_BASE,
          adicNocturnoHora: 73633,
          adicNocturnoNoRemHora: 1620
        },
        filas: FILAS_NOV_2026
      }
    ];

    const feriados = FERIADOS_INICIALES.map((f) => ({ ...f }));

    // Jornadas exactas del usuario 2 (Trabajador Demo) — Sección 12.3
    const rawJornadas = [
      // Octubre 2026 Q1: suma exactamente 4781 centésimas totales y 167 nocturnas
      { usuarioId: 2, fecha: '2026-10-02', tipo: 'trabajada', inicio: '12:00', fin: '19:00', programadoInicio: '12:00', programadoFin: '19:00', origen: 'pdf_ia', observacion: 'Turno salón Q1' },
      { usuarioId: 2, fecha: '2026-10-03', tipo: 'trabajada', inicio: '16:20', fin: '22:40', programadoInicio: '16:20', programadoFin: '22:40', origen: 'pdf_ia', observacion: 'Turno tarde-noche (100 min noct.)' },
      { usuarioId: 2, fecha: '2026-10-05', tipo: 'trabajada', inicio: '12:00', fin: '19:00', programadoInicio: '12:00', programadoFin: '19:00', origen: 'pdf_ia', observacion: '' },
      { usuarioId: 2, fecha: '2026-10-07', tipo: 'trabajada', inicio: '12:00', fin: '19:00', programadoInicio: '12:00', programadoFin: '19:00', origen: 'pdf_ia', observacion: '' },
      { usuarioId: 2, fecha: '2026-10-09', tipo: 'trabajada', inicio: '12:00', fin: '19:00', programadoInicio: '12:00', programadoFin: '19:00', origen: 'pdf_ia', observacion: '' },
      { usuarioId: 2, fecha: '2026-10-11', tipo: 'trabajada', inicio: '12:00', fin: '19:00', programadoInicio: '12:00', programadoFin: '19:00', origen: 'pdf_ia', observacion: '' },
      { usuarioId: 2, fecha: '2026-10-14', tipo: 'trabajada', inicio: '12:00', fin: '18:29', programadoInicio: '12:00', programadoFin: '18:29', origen: 'manual', observacion: 'Cierre de quincena' },

      // Octubre 2026 Q2: suma exactamente 2244 centésimas totales y 20 nocturnas + 1 ausencia justificada
      { usuarioId: 2, fecha: '2026-10-18', tipo: 'trabajada', inicio: '12:00', fin: '20:00', programadoInicio: '12:00', programadoFin: '20:00', origen: 'pdf_ia', observacion: '' },
      { usuarioId: 2, fecha: '2026-10-21', tipo: 'ausencia_justificada', inicio: null, fin: null, origen: 'manual', observacion: 'Certificado médico (afecta premio Art. 50)' },
      { usuarioId: 2, fecha: '2026-10-24', tipo: 'trabajada', inicio: '13:00', fin: '20:10', programadoInicio: '13:00', programadoFin: '20:10', origen: 'pdf_ia', observacion: '' },
      { usuarioId: 2, fecha: '2026-10-28', tipo: 'trabajada', inicio: '13:56', fin: '21:12', programadoInicio: '13:56', programadoFin: '21:12', origen: 'pdf_ia', observacion: '12 min nocturnos post-21:00' },

      // Noviembre 2026 (Período abierto para explorar y probar CRUD completo con extras y gerentes)
      { usuarioId: 2, fecha: '2026-11-02', tipo: 'trabajada', inicio: '14:00', fin: '21:30', programadoInicio: '14:00', programadoFin: '21:30', extrasAntesMin: 0, extrasDespuesMin: 0, gerenteAutoriza: '', origen: 'pdf_ia', observacion: 'Inicio mes escala Noviembre' },
      { usuarioId: 2, fecha: '2026-11-04', tipo: 'trabajada', inicio: '15:30', fin: '23:30', programadoInicio: '16:00', programadoFin: '23:30', extrasAntesMin: 30, extrasDespuesMin: 0, gerenteAutoriza: 'Marcos Díaz', origen: 'pdf_ia', observacion: 'Me pidieron entrar 30 min antes por falta en cocina' },
      { usuarioId: 2, fecha: '2026-11-06', tipo: 'trabajada', inicio: '12:00', fin: '19:30', programadoInicio: '12:00', programadoFin: '19:00', extrasAntesMin: 0, extrasDespuesMin: 30, gerenteAutoriza: 'Sofía López', origen: 'manual', observacion: 'Me quedé 30 min después por pico de salón' },
      { usuarioId: 2, fecha: '2026-11-08', tipo: 'trabajada', inicio: '17:00', fin: '00:30', programadoInicio: '17:00', programadoFin: '00:30', extrasAntesMin: 0, extrasDespuesMin: 0, gerenteAutoriza: '', origen: 'pdf_ia', observacion: 'Cruce de medianoche' },
      { usuarioId: 2, fecha: '2026-11-10', tipo: 'trabajada', inicio: '12:00', fin: '19:00', programadoInicio: '12:00', programadoFin: '19:00', extrasAntesMin: 0, extrasDespuesMin: 0, gerenteAutoriza: '', origen: 'pdf_ia', observacion: '' },
      { usuarioId: 2, fecha: '2026-11-12', tipo: 'franco', inicio: null, fin: null, origen: 'pdf_ia', observacion: 'Franco semanal' },
      { usuarioId: 2, fecha: '2026-11-14', tipo: 'trabajada', inicio: '15:45', fin: '23:45', programadoInicio: '16:00', programadoFin: '23:00', extrasAntesMin: 15, extrasDespuesMin: 45, gerenteAutoriza: 'Marcos Díaz', origen: 'manual', observacion: 'Entré 15 min antes y me quedé 45 min para cierre' },
      { usuarioId: 2, fecha: '2026-11-17', tipo: 'trabajada', inicio: '12:00', fin: '19:00', programadoInicio: '12:00', programadoFin: '19:00', extrasAntesMin: 0, extrasDespuesMin: 0, gerenteAutoriza: '', origen: 'pdf_ia', observacion: '' },
      { usuarioId: 2, fecha: '2026-11-19', tipo: 'trabajada', inicio: '15:00', fin: '23:00', programadoInicio: '15:00', programadoFin: '22:30', extrasAntesMin: 0, extrasDespuesMin: 30, gerenteAutoriza: 'Carlos Méndez', origen: 'pdf_ia', observacion: 'Extensión de cierre 30 min' },
      { usuarioId: 2, fecha: '2026-11-21', tipo: 'trabajada', inicio: '16:00', fin: '23:30', programadoInicio: '16:00', programadoFin: '23:30', extrasAntesMin: 0, extrasDespuesMin: 0, gerenteAutoriza: '', origen: 'pdf_ia', observacion: '' },
      { usuarioId: 2, fecha: '2026-11-23', tipo: 'trabajada', inicio: '12:00', fin: '20:00', programadoInicio: '12:00', programadoFin: '20:00', extrasAntesMin: 0, extrasDespuesMin: 0, gerenteAutoriza: '', origen: 'manual', observacion: 'Feriado Día de la Soberanía Nacional (+150% Art. 63)' },
      { usuarioId: 2, fecha: '2026-11-26', tipo: 'trabajada', inicio: '14:00', fin: '21:30', programadoInicio: '14:00', programadoFin: '21:30', extrasAntesMin: 0, extrasDespuesMin: 0, gerenteAutoriza: '', origen: 'pdf_ia', observacion: '' },
      { usuarioId: 2, fecha: '2026-11-28', tipo: 'trabajada', inicio: '16:00', fin: '23:00', programadoInicio: '16:00', programadoFin: '23:00', extrasAntesMin: 0, extrasDespuesMin: 0, gerenteAutoriza: '', origen: 'pdf_ia', observacion: '' },

      // Algunas jornadas para Admin (usuario 1) para que el tablero de Admin también tenga vida
      { usuarioId: 1, fecha: '2026-11-03', tipo: 'trabajada', inicio: '09:00', fin: '17:00', programadoInicio: '09:00', programadoFin: '17:00', origen: 'manual', observacion: 'Supervisión turno mañana' },
      { usuarioId: 1, fecha: '2026-11-05', tipo: 'trabajada', inicio: '14:00', fin: '22:00', programadoInicio: '14:00', programadoFin: '22:00', origen: 'manual', observacion: 'Cierre de local' },
      { usuarioId: 1, fecha: '2026-11-10', tipo: 'trabajada', inicio: '09:00', fin: '17:30', programadoInicio: '09:00', programadoFin: '17:00', origen: 'manual', observacion: '30 min adicionales inventario' },
      { usuarioId: 1, fecha: '2026-11-23', tipo: 'trabajada', inicio: '10:00', fin: '18:00', programadoInicio: '10:00', programadoFin: '18:00', origen: 'manual', observacion: 'Guardia feriado Soberanía Nacional' }
    ];

    const jornadas = rawJornadas.map((j, idx) => {
      const clasif = clasificarJornada(j, feriados);
      return {
        id: idx + 1,
        ...j,
        ...clasif,
        adicionalesManual: false
      };
    });

    // Helper para agregar jornadas de un período/tipo
    function agregarParaPeriodo(uid, periodo, tipo) {
      const list = jornadas.filter((j) => {
        if (j.usuarioId !== uid || !j.fecha.startsWith(periodo)) return false;
        const dia = Number(j.fecha.slice(8, 10));
        if (tipo === 'q1') return dia <= 15;
        if (tipo === 'q2') return dia >= 16;
        return true;
      });
      const trab = list.filter((j) => j.tipo === 'trabajada');
      return {
        jornadasTrabajadas: trab.length,
        minutosTotales: trab.reduce((s, j) => s + j.minutosTotales, 0),
        centesimasTotales: trab.reduce((s, j) => s + j.centesimasTotales, 0),
        centesimasNocturnas: trab.reduce((s, j) => s + j.centesimasNocturnas, 0),
        centesimasFeriado: trab.reduce((s, j) => s + j.centesimasFeriado, 0),
        centesimasAdicionales50: trab.reduce((s, j) => s + (j.esAdicionalAl100 ? 0 : j.centesimasAdicionales), 0),
        centesimasAdicionales100: trab.reduce((s, j) => s + (j.esAdicionalAl100 ? j.centesimasAdicionales : 0), 0),
        tieneInasistencia: list.some((j) => j.tipo === 'ausencia_injustificada' || j.tipo === 'ausencia_justificada' || j.incumplida)
      };
    }

    // Calcular snapshots exactos de Octubre 2026 Q1 y Q2 para usuario 2
    const aggOctQ1 = agregarParaPeriodo(2, '2026-10', 'q1');
    const snapOctQ1 = calcularLiquidacion({
      periodo: '2026-10',
      tipo: 'q1',
      ...aggOctQ1,
      escala: escalas[0],
      perfil: perfiles[2],
      presentismoModo: 'auto'
    });

    const aggOctQ2 = agregarParaPeriodo(2, '2026-10', 'q2');
    const snapOctQ2 = calcularLiquidacion({
      periodo: '2026-10',
      tipo: 'q2',
      ...aggOctQ2,
      escala: escalas[0],
      perfil: perfiles[2],
      presentismoModo: 'no',
      tieneInasistenciaOIncumplidaMes: true,
      baseRemunerativaQ1ParaPresentismo: snapOctQ1.baseRemunerativaSinPresentismo
    });

    const liquidaciones = [
      {
        id: 1,
        usuarioId: 2,
        periodo: '2026-10',
        tipo: 'q1',
        estado: 'cerrada',
        presentismoModo: 'auto',
        versionEscalaId: 1,
        snapshot: snapOctQ1,
        netoOficial: 28921900,
        observacion: 'Conciliado al centavo contra recibo oficial 1.ª Quincena Octubre 2026.',
        motivoAnulacion: null,
        cerradaAt: '2026-10-16T18:30:00Z',
        createdAt: '2026-10-16T12:00:00Z'
      },
      {
        id: 2,
        usuarioId: 2,
        periodo: '2026-10',
        tipo: 'q2',
        estado: 'cerrada',
        presentismoModo: 'no',
        versionEscalaId: 1,
        snapshot: snapOctQ2,
        netoOficial: 9589200,
        observacion: 'Conciliado al centavo contra recibo oficial 2.ª Quincena Octubre 2026 (incluye Obra Social Art. 92 ter).',
        motivoAnulacion: null,
        cerradaAt: '2026-11-02T19:15:00Z',
        createdAt: '2026-11-01T15:00:00Z'
      },
      {
        id: 3,
        usuarioId: 2,
        periodo: '2026-11',
        tipo: 'q1',
        estado: 'borrador',
        presentismoModo: 'auto',
        versionEscalaId: 2,
        snapshot: null,
        netoOficial: null,
        observacion: 'Borrador abierto con escala oficial Noviembre 2026.',
        motivoAnulacion: null,
        cerradaAt: null,
        createdAt: '2026-11-16T10:00:00Z'
      }
    ];

    const auditoria = [
      {
        id: 1,
        fecha: '2026-10-01T09:10:00Z',
        usuario: 'Administrador SIGCH',
        entidad: 'escala',
        entidadId: 1,
        accion: 'CREAR',
        resumen: 'Alta de escala Octubre 2026 — Servicios Rápidos (16 categorías)',
        antes: null,
        despues: { vigenciaDesde: '2026-10', filas: 16 }
      },
      {
        id: 2,
        fecha: '2026-10-16T18:30:00Z',
        usuario: 'Trabajador Demo',
        entidad: 'liquidacion',
        entidadId: 1,
        accion: 'CERRAR',
        resumen: 'Cierre de liquidación 2026-10 (1.ª quincena) — Neto $ 289.219,00',
        antes: { estado: 'borrador' },
        despues: { estado: 'cerrada', neto: 28921900, diferenciaOficial: 0 }
      },
      {
        id: 3,
        fecha: '2026-11-01T08:00:00Z',
        usuario: 'Administrador SIGCH',
        entidad: 'escala',
        entidadId: 2,
        accion: 'CREAR',
        resumen: 'Alta de Escala Oficial Noviembre 2026 (+7,40% básico)',
        antes: null,
        despues: { vigenciaDesde: '2026-11', valorHoraPuesto30: 691991 }
      },
      {
        id: 4,
        fecha: '2026-11-02T19:15:00Z',
        usuario: 'Trabajador Demo',
        entidad: 'liquidacion',
        entidadId: 2,
        accion: 'CERRAR',
        resumen: 'Cierre de liquidación 2026-10 (2.ª quincena) — Neto $ 95.892,00',
        antes: { estado: 'borrador' },
        despues: { estado: 'cerrada', neto: 9589200, diferenciaOficial: 0 }
      }
    ];

    return {
      version: 1,
      currentUserId: 2, // Empieza como Trabajador Demo; se puede cambiar a Admin en 1 clic
      isLoggedIn: false, // Muestra la portada editorial inspirada en la referencia al entrar
      selectedMonth: '2026-11',
      usuarios,
      perfiles,
      escalas,
      feriados,
      jornadas,
      liquidaciones,
      importaciones: [],
      auditoria,
      nextIds: {
        usuario: 4,
        escala: 3,
        feriado: 29,
        jornada: jornadas.length + 1,
        liquidacion: 4,
        importacion: 1,
        auditoria: 5
      }
    };
  }

  global.SIGCHEngine = {
    roundHalfUp,
    minutosACentesimas,
    parseHoraAMinutos,
    minutosAHora,
    calcularFranjaRealConExtras,
    CATEGORIAS_MCDONALDS,
    sumarDiasISO,
    diaSemanaNumero,
    nombreDiaSemana,
    diasEnMes,
    DIAS_SEMANA,
    DIAS_CORTO,
    MESES,
    formatearPesos,
    formatearHoras,
    formatearMinutos,
    formatearFecha,
    formatearPeriodo,
    formatearPorcentajeBp,
    validarCuil,
    formatearCuil,
    numeroALetrasPesos,
    calcularDiaDelGremio,
    obtenerFeriadosConGremio,
    esFechaFeriadoConRecargo,
    calcularAntiguedad,
    clasificarJornada,
    resolverEscalaVigente,
    buscarFilaPuesto,
    calcularImporteEstimadoDia,
    calcularLiquidacion,
    PARAMETROS_BASE,
    crearEstadoInicial
  };
})(window);
