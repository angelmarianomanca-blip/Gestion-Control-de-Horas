/* ==========================================================================
   SIGCH v1.0 — Aplicación Mockup Interactiva Full-CRUD
   Estado persistente en localStorage · Motor CCT 329/2000 · Chart.js
   ========================================================================== */

(function () {
  'use strict';

  const E = window.SIGCHEngine;
  const STORAGE_KEY = 'sigch_mockup_state_v2';

  // --- Estado global ---
  let state = cargarEstado();
  let ui = {
    route: 'tablero', // tablero | jornadas | liquidaciones | convenio | feriados | usuarios | perfil
    heroSlide: 0,
    // Sub-vistas
    jornadasTab: 'lista', // lista | importar
    liqTab: 'lista', // lista | simulador | detalle
    selectedLiqId: 1,
    convTab: 'vigente', // vigente | versiones | importar
    convPeriodo: '2026-11',
    feriadosAnio: 2026,
    usuariosTab: 'lista', // lista | auditoria
    // Filtros
    jornadaFilterTipo: 'todos',
    jornadaFilterOrigen: 'todos',
    jornadaSearch: '',
    liqFilterAnio: 'todos',
    liqFilterTipo: 'todos',
    liqFilterEstado: 'todos',
    auditoriaFilterEntidad: 'todos',
    showAllConceptos: false,
    showAccessibleDays: false,
    // Simulador
    simPeriodo: '2026-11',
    simTipo: 'q1',
    simPresentismo: 'auto',
    simManualOverride: false,
    simHorasTot: 47.81,
    simHorasNoct: 1.67,
    simHorasFer: 0,
    simHorasAdic: 0,
    // Búsqueda PDF de horarios (lectura real PDF.js + Gemini API opcional)
    pdfSearchName: '',
    pdfSearchQuincena: 'q2', // q1 | q2
    pdfSaveNameToProfile: true,
    geminiApiKey: (() => { try { return sessionStorage.getItem('sigch_gemini_key') || ''; } catch (_) { return ''; } })(),
    lastUploadedPdfFile: null,
    lastPdfResult: null,
    // Importaciones borrador activas en UI
    importHorariosDraft: null,
    importHorariosStep: 'upload', // upload | loading | review | notfound | scanned | error
    importHorariosError: '',
    importConvenioDraft: null,
    importConvenioStep: 'upload', // upload | loading | review
    // Charts instances
    chartMensual: null,
    chartAnual: null,
    deferredInstallPrompt: null
  };

  // Registrar Service Worker PWA y capturar evento de instalación nativa
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
  window.addEventListener('beforeinstallprompt', (ev) => {
    ev.preventDefault();
    ui.deferredInstallPrompt = ev;
  });

  function openInstallAppModal() {
    const canInstallNative = Boolean(ui.deferredInstallPrompt);
    openModal(`
      <div class="modal-header">
        <div>
          <span class="micro-label" style="color:var(--amber-glow)">PWA Instalable · Celular &amp; Escritorio</span>
          <h3>App SIGCH e Ícono</h3>
        </div>
        <button class="icon-btn" onclick="SIGCHApp.closeModal()" aria-label="Cerrar">&times;</button>
      </div>
      <div class="modal-body">
        <div class="app-icon-preview-grid">
          <img src="icons/icon-512.png" alt="Ícono oficial SIGCH" onerror="this.src='icons/icon-sigch.svg'" />
          <div>
            <span class="micro-label" style="color:var(--amber-glow)">Ícono Oficial SIGCH</span>
            <h4 class="serif" style="font-size:24px; margin:4px 0 8px; font-weight:400; letter-spacing:0.06em">LISTO PARA TU CELULAR</h4>
            <p style="font-size:12.5px; color:var(--ink-secondary); margin:0 0 12px">
              Instalalo como aplicación nativa en Android o iPhone (pantalla completa, sin barra del navegador) o descargá el ícono oficial en alta resolución.
            </p>
            ${canInstallNative
              ? `<button class="btn btn-amber" onclick="SIGCHApp.triggerPwaInstall()">Instalar App en este Dispositivo</button>`
              : `<span class="badge badge-teal">Compatible con Android (Chrome) e iPhone (Safari)</span>`}
          </div>
        </div>

        <div style="margin-bottom:18px">
          <span class="micro-label" style="display:block; margin-bottom:10px">Descargar Ícono de la App</span>
          <div style="display:flex; flex-wrap:wrap; gap:8px">
            <a class="btn btn-primary btn-sm" href="icons/icon-512.png" download="SIGCH-icono-512x512.png">&#8681; PNG 512&times;512 (HD)</a>
            <a class="btn btn-sm" href="icons/icon-192.png" download="SIGCH-icono-192x192.png">&#8681; PNG 192&times;192 (Android)</a>
            <a class="btn btn-sm" href="icons/apple-touch-icon.png" download="SIGCH-icono-iOS-180x180.png">&#8681; PNG 180&times;180 (iPhone)</a>
            <a class="btn btn-sm btn-ghost" href="icons/icon-sigch.svg" download="SIGCH-icono-vector.svg">&#8681; Vector SVG</a>
          </div>
        </div>

        <div class="grid-2" style="gap:12px">
          <div class="card" style="padding:14px">
            <span class="micro-label" style="color:var(--amber-glow)">Android (Chrome / Edge)</span>
            <ol style="margin:8px 0 0; padding-left:18px; font-size:12px; color:var(--ink-secondary); display:flex; flex-direction:column; gap:4px">
              <li>Abrí SIGCH en Chrome desde tu celular.</li>
              <li>Tocá el menú <strong>&#8942;</strong> (arriba a la derecha).</li>
              <li>Elegí <strong>«Instalar aplicación»</strong> o <strong>«Agregar a pantalla principal»</strong>.</li>
            </ol>
          </div>
          <div class="card" style="padding:14px">
            <span class="micro-label" style="color:var(--amber-glow)">iPhone / iPad (Safari)</span>
            <ol style="margin:8px 0 0; padding-left:18px; font-size:12px; color:var(--ink-secondary); display:flex; flex-direction:column; gap:4px">
              <li>Abrí SIGCH en Safari.</li>
              <li>Tocá el botón <strong>Compartir</strong> (cuadrado con flecha arriba).</li>
              <li>Elegí <strong>«Agregar a inicio»</strong> y confirmá.</li>
            </ol>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-primary" onclick="SIGCHApp.closeModal()">Cerrar</button>
      </div>
    `);
  }

  async function triggerPwaInstall() {
    if (!ui.deferredInstallPrompt) {
      toast('Usá el menú de tu navegador → "Agregar a pantalla principal".', 'info');
      return;
    }
    ui.deferredInstallPrompt.prompt();
    const res = await ui.deferredInstallPrompt.userChoice;
    ui.deferredInstallPrompt = null;
    if (res && res.outcome === 'accepted') {
      toast('¡App SIGCH instalada en tu dispositivo!', 'ok');
      closeModal();
    }
  }

  function cargarEstado() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && Array.isArray(parsed.escalas)) {
          return parsed;
        }
      }
    } catch (_) {}
    const fresh = E.crearEstadoInicial();
    guardarEstado(fresh);
    return fresh;
  }

  function guardarEstado(st = state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch (_) {}
  }

  function resetearDemo() {
    state = E.crearEstadoInicial();
    state.isLoggedIn = true;
    guardarEstado();
    toast('Datos demo restaurados con las conciliaciones exactas de Octubre y Noviembre 2026.', 'ok');
    render();
  }

  // --- Helpers de usuario, permisos y auditoría ---
  function currentUser() {
    return state.usuarios.find((u) => u.id === state.currentUserId) || state.usuarios[0];
  }

  function currentPerfil() {
    return state.perfiles[state.currentUserId] || null;
  }

  function obtenerGerentesConocidos() {
    const set = new Set(['Marcos Díaz', 'Sofía López', 'Carlos Méndez']);
    for (const j of state.jornadas) {
      if (j.gerenteAutoriza && j.gerenteAutoriza.trim()) {
        set.add(j.gerenteAutoriza.trim());
      }
    }
    return Array.from(set).sort();
  }

  // Selector rápido de Categoría McDonald's (Empleado Principal/Principiante 28, Empleado A 29, Empleado B 30)
  function renderCategoriaMcBar(periodo) {
    const perfil = currentPerfil();
    if (!perfil) return '';
    const escala = E.resolverEscalaVigente(state.escalas, periodo) || state.escalas[state.escalas.length - 1];
    const codActual = Number(perfil.codigoPuesto);
    const esOtraCategoria = !E.CATEGORIAS_MCDONALDS.some((c) => c.codigo === codActual);
    const infoActual = escala ? E.buscarFilaPuesto(escala, codActual) : null;

    return `
      <div class="cat-mc-bar no-print">
        <div>
          <span class="micro-label" style="color:var(--amber-glow)">Mi Categoría McDonald's · CCT 329/2000</span>
          <div style="font-size:12px; color:var(--ink-secondary); margin-top:2px">
            Elegí tu categoría para recalcular tu valor hora y tus recibos quincenales al instante${esOtraCategoria && infoActual ? ` · Actual: <strong>${escapeHtml(infoActual.puesto.nombre)} (Cód. ${codActual})</strong>` : ''}.
          </div>
        </div>
        <div class="cat-mc-options" role="group" aria-label="Categoría del empleado">
          ${E.CATEGORIAS_MCDONALDS.map((cat) => {
            const found = escala ? E.buscarFilaPuesto(escala, cat.codigo) : null;
            const rate = found ? E.formatearPesos(found.fila.valorHora) + '/h' : '—';
            const active = codActual === cat.codigo;
            return `
              <button type="button" class="cat-mc-btn ${active ? 'active' : ''}" onclick="SIGCHApp.setCategoriaMc(${cat.codigo})">
                <span class="cat-name">${escapeHtml(cat.etiqueta)}</span>
                <span class="cat-rate">${rate} · Cód. ${cat.codigo}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function setCategoriaMc(codigoPuesto) {
    const uid = state.currentUserId;
    const p = state.perfiles[uid];
    if (!p) return;
    const antes = p.codigoPuesto;
    if (Number(antes) === Number(codigoPuesto)) return;
    p.codigoPuesto = Number(codigoPuesto);
    const cat = E.CATEGORIAS_MCDONALDS.find((c) => c.codigo === Number(codigoPuesto));
    registrarAuditoria('perfil', uid, 'EDITAR', `Cambio de categoría laboral a ${cat ? cat.etiqueta : 'Cód. ' + codigoPuesto}`, { codigoPuesto: antes }, { codigoPuesto: p.codigoPuesto });
    guardarEstado();
    toast(`Categoría actualizada a ${cat ? cat.etiqueta : 'Cód. ' + codigoPuesto}. Tus pre-recibos quincenales abiertos se recalcularon.`, 'ok');
    render();
  }

  function isAdmin() {
    return currentUser()?.rol === 'admin';
  }

  function registrarAuditoria(entidad, entidadId, accion, resumen, antes, despues) {
    const u = currentUser();
    state.auditoria.unshift({
      id: state.nextIds.auditoria++,
      fecha: new Date().toISOString(),
      usuario: u ? u.nombre : 'Sistema',
      entidad,
      entidadId,
      accion,
      resumen,
      antes: antes ?? null,
      despues: despues ?? null
    });
    guardarEstado();
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(msg, type = 'info') {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = `toast ${type === 'ok' ? 'toast-ok' : type === 'err' ? 'toast-err' : ''}`;
    el.innerHTML = `<span>${escapeHtml(msg)}</span><button style="background:none;border:none;color:inherit;cursor:pointer;font-size:15px;line-height:1" aria-label="Cerrar">&times;</button>`;
    el.querySelector('button').onclick = () => el.remove();
    root.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 4600);
  }

  // --- Lógica de dominio sobre el estado (Servicios equivalentes a Sección 10.2) ---
  function esFechaEnPeriodoCerrado(fechaISO, uid = state.currentUserId) {
    const periodo = fechaISO.slice(0, 7);
    const dia = Number(fechaISO.slice(8, 10));
    return state.liquidaciones.some((l) => {
      if (l.usuarioId !== uid || l.estado !== 'cerrada' || l.periodo !== periodo) return false;
      if (l.tipo === 'mensual') return true;
      if (l.tipo === 'q1' && dia <= 15) return true;
      if (l.tipo === 'q2' && dia >= 16) return true;
      return false;
    });
  }

  function escalaEnUsoPorCerrada(escalaId) {
    return state.liquidaciones.some((l) => l.estado === 'cerrada' && l.versionEscalaId === escalaId);
  }

  function agregarJornadasPeriodo(uid, periodo, tipo) {
    const allMonth = state.jornadas.filter((j) => j.usuarioId === uid && j.fecha.startsWith(periodo));
    const list = allMonth.filter((j) => {
      const dia = Number(j.fecha.slice(8, 10));
      if (tipo === 'q1') return dia <= 15;
      if (tipo === 'q2') return dia >= 16;
      return true;
    });
    const trab = list.filter((j) => j.tipo === 'trabajada');
    const inasistencia = allMonth.find(
      (j) => j.tipo === 'ausencia_injustificada' || j.tipo === 'ausencia_justificada' || j.incumplida
    );
    let motivo = null;
    if (inasistencia) {
      if (inasistencia.tipo === 'ausencia_injustificada') motivo = `Ausencia injustificada el ${E.formatearFecha(inasistencia.fecha)}.`;
      else if (inasistencia.tipo === 'ausencia_justificada') motivo = `Ausencia justificada el ${E.formatearFecha(inasistencia.fecha)} (Art. 50 solo exceptúa licencia anual).`;
      else motivo = `Jornada incumplida el ${E.formatearFecha(inasistencia.fecha)}.`;
    }
    return {
      jornadasTrabajadas: trab.length,
      minutosTotales: trab.reduce((s, j) => s + j.minutosTotales, 0),
      centesimasTotales: trab.reduce((s, j) => s + j.centesimasTotales, 0),
      centesimasNocturnas: trab.reduce((s, j) => s + j.centesimasNocturnas, 0),
      centesimasFeriado: trab.reduce((s, j) => s + j.centesimasFeriado, 0),
      centesimasAdicionales50: trab.reduce((s, j) => s + (j.esAdicionalAl100 ? 0 : j.centesimasAdicionales), 0),
      centesimasAdicionales100: trab.reduce((s, j) => s + (j.esAdicionalAl100 ? j.centesimasAdicionales : 0), 0),
      tieneInasistenciaOIncumplidaMes: Boolean(inasistencia),
      motivoPerdidaPresentismo: motivo
    };
  }

  function calcularLiquidacionViva(uid, periodo, tipo, presentismoModo = 'auto') {
    const perfil = state.perfiles[uid];
    if (!perfil || !perfil.codigoPuesto || !perfil.fechaIngreso) return null;
    const escala = E.resolverEscalaVigente(state.escalas, periodo);
    if (!escala) return null;

    let baseQ1 = 0;
    if (tipo === 'q2') {
      const q1Cerrada = state.liquidaciones.find(
        (l) => l.usuarioId === uid && l.periodo === periodo && l.tipo === 'q1' && l.estado === 'cerrada' && l.snapshot
      );
      if (q1Cerrada) {
        baseQ1 = q1Cerrada.snapshot.baseRemunerativaSinPresentismo || 0;
      } else {
        const aggQ1 = agregarJornadasPeriodo(uid, periodo, 'q1');
        const calcQ1 = E.calcularLiquidacion({
          periodo, tipo: 'q1', ...aggQ1, escala, perfil, presentismoModo: 'auto'
        });
        baseQ1 = calcQ1.baseRemunerativaSinPresentismo;
      }
    }

    const agg = agregarJornadasPeriodo(uid, periodo, tipo);
    return E.calcularLiquidacion({
      periodo,
      tipo,
      ...agg,
      escala,
      perfil,
      presentismoModo,
      baseRemunerativaQ1ParaPresentismo: baseQ1
    });
  }

  function resolverDatosLiquidacion(liq) {
    if (liq.estado === 'cerrada' && liq.snapshot) {
      return liq.snapshot;
    }
    if (liq.estado === 'anulada' && liq.snapshot) {
      return liq.snapshot;
    }
    return calcularLiquidacionViva(liq.usuarioId, liq.periodo, liq.tipo, liq.presentismoModo);
  }

  function reclasificarJornadasPorFeriado(fechaISO) {
    const fechaAnterior = E.sumarDiasISO(fechaISO, -1);
    let count = 0;
    state.jornadas = state.jornadas.map((j) => {
      if ((j.fecha === fechaISO || j.fecha === fechaAnterior) && !esFechaEnPeriodoCerrado(j.fecha, j.usuarioId)) {
        const clasif = E.clasificarJornada(j, state.feriados);
        count++;
        return { ...j, ...clasif };
      }
      return j;
    });
    return count;
  }

  function calcularAlertasInApp() {
    const alertas = [];
    const uid = state.currentUserId;
    const perfil = currentPerfil();
    const mes = state.selectedMonth;
    const escala = E.resolverEscalaVigente(state.escalas, mes);

    if (!perfil || !perfil.codigoPuesto || !perfil.fechaIngreso) {
      alertas.push({
        nivel: 'danger',
        titulo: 'Perfil laboral incompleto',
        detalle: 'Completá tu código de puesto y fecha de ingreso para poder liquidar y calcular antigüedad.',
        accion: { label: 'Completar perfil', route: 'perfil' }
      });
    } else if (escala) {
      const ant = E.calcularAntiguedad(
        perfil.fechaIngreso, mes,
        escala.parametros.pctAntiguedadPorAnio,
        escala.parametros.aniosMinimosAntiguedad
      );
      if (ant.diasHastaProximoSalto !== null && ant.diasHastaProximoSalto >= 0 && ant.diasHastaProximoSalto <= 95) {
        alertas.push({
          nivel: 'amber',
          titulo: 'Próximo salto de antigüedad',
          detalle: `El ${E.formatearFecha(ant.proximoSaltoFecha)} cumplís ${ant.aniosCumplidos + 1} años (${ant.aniosCumplidos + 1}% Art. 51).`,
          accion: { label: 'Ver perfil', route: 'perfil' }
        });
      }
    }

    // Presentismo en riesgo en el mes seleccionado
    const aggMes = agregarJornadasPeriodo(uid, mes, 'mensual');
    if (aggMes.tieneInasistenciaOIncumplidaMes) {
      alertas.push({
        nivel: 'amber',
        titulo: `Presentismo en riesgo (${E.formatearPeriodo(mes)})`,
        detalle: aggMes.motivoPerdidaPresentismo,
        accion: { label: 'Revisar jornadas', route: 'jornadas' }
      });
    }

    // Quincena sin liquidación cerrada en mes actual
    const tieneQ1 = state.liquidaciones.some((l) => l.usuarioId === uid && l.periodo === mes && l.tipo === 'q1' && l.estado === 'cerrada');
    const q1Horas = agregarJornadasPeriodo(uid, mes, 'q1').centesimasTotales;
    if (q1Horas > 0 && !tieneQ1) {
      alertas.push({
        nivel: 'teal',
        titulo: `1.ª Quincena sin cerrar (${E.formatearPeriodo(mes)})`,
        detalle: `Tenés ${E.formatearHoras(q1Horas)} cargadas sin liquidación cerrada.`,
        accion: { label: 'Ir a liquidaciones', route: 'liquidaciones' }
      });
    }

    // Escala futura o actualización
    const futuras = state.escalas.filter((e) => e.activa && e.vigenciaDesde > mes);
    if (futuras.length > 0) {
      alertas.push({
        nivel: 'emerald',
        titulo: 'Nueva escala con vigencia futura',
        detalle: `Escala "${futuras[0].nombre}" vigente desde ${E.formatearPeriodo(futuras[0].vigenciaDesde)}.`,
        accion: { label: 'Ver convenio', route: 'convenio' }
      });
    }

    // Importación borrador pendiente
    if (ui.importHorariosDraft || ui.importConvenioDraft) {
      alertas.push({
        nivel: 'amber',
        titulo: 'Importación PDF pendiente de confirmar',
        detalle: 'Tenés una extracción de IA en estado borrador esperando revisión.',
        accion: { label: 'Revisar borrador', route: ui.importHorariosDraft ? 'jornadas' : 'convenio' }
      });
    }

    return alertas;
  }

  // --- Navegación y cambio de mes ---
  function navigate(route, opts = {}) {
    if (route === 'usuarios' && !isAdmin()) {
      toast('403 SIN_PERMISO — El módulo de Usuarios y Auditoría es exclusivo para Administradores.', 'err');
      return;
    }
    ui.route = route;
    if (opts.jornadasTab) ui.jornadasTab = opts.jornadasTab;
    if (opts.liqTab) ui.liqTab = opts.liqTab;
    if (opts.selectedLiqId) ui.selectedLiqId = opts.selectedLiqId;
    if (opts.convTab) ui.convTab = opts.convTab;
    closeSheet();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function shiftMonth(delta) {
    const [y, m] = state.selectedMonth.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
    state.selectedMonth = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
    guardarEstado();
    render();
  }

  // --- Overlays: Modal & Sheet ---
  function openModal(html, large = false) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop" id="active-modal-backdrop">
        <div class="modal-box ${large ? 'modal-lg' : ''}" role="dialog" aria-modal="true">
          ${html}
        </div>
      </div>
    `;
    document.getElementById('active-modal-backdrop').addEventListener('click', (ev) => {
      if (ev.target.id === 'active-modal-backdrop') closeModal();
    });
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
  }

  function openSheet(html) {
    const root = document.getElementById('sheet-root');
    root.innerHTML = `
      <div class="sheet-backdrop" id="active-sheet-backdrop">
        <div class="sheet-panel" role="dialog" aria-modal="true">
          ${html}
        </div>
      </div>
    `;
    document.getElementById('active-sheet-backdrop').addEventListener('click', (ev) => {
      if (ev.target.id === 'active-sheet-backdrop') closeSheet();
    });
  }

  function closeSheet() {
    const root = document.getElementById('sheet-root');
    if (root) root.innerHTML = '';
  }

  function openConfirmDialog({ titulo, mensaje, confirmarTexto = 'Confirmar', peligro = false, pedirMotivo = false, onConfirm }) {
    openModal(`
      <div class="modal-header">
        <h3>${escapeHtml(titulo)}</h3>
        <button class="icon-btn" onclick="SIGCHApp.closeModal()" aria-label="Cerrar">&times;</button>
      </div>
      <div class="modal-body">
        <p style="margin:0 0 14px; color:var(--ink-secondary)">${escapeHtml(mensaje)}</p>
        ${pedirMotivo ? `
          <div class="form-field">
            <label for="confirm-motivo">Motivo obligatorio *</label>
            <textarea id="confirm-motivo" class="form-control" rows="3" placeholder="Indicá el motivo de esta operación..."></textarea>
            <span class="field-error hidden" id="confirm-motivo-err">El motivo es obligatorio (mínimo 5 caracteres).</span>
          </div>
        ` : ''}
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" onclick="SIGCHApp.closeModal()">Cancelar</button>
        <button class="btn ${peligro ? 'btn-danger' : 'btn-amber'}" id="confirm-ok-btn">${escapeHtml(confirmarTexto)}</button>
      </div>
    `);
    document.getElementById('confirm-ok-btn').onclick = () => {
      let motivo = null;
      if (pedirMotivo) {
        motivo = (document.getElementById('confirm-motivo').value || '').trim();
        if (motivo.length < 5) {
          document.getElementById('confirm-motivo-err').classList.remove('hidden');
          return;
        }
      }
      closeModal();
      onConfirm(motivo);
    };
  }

  // ==========================================================================
  // 1. PORTADA EDITORIAL / LOGIN (Inspirada en referencia PIZZO)
  // ==========================================================================
  const HERO_SLIDES = [
    {
      kicker: 'CCT N.º 329/2000 · RAMA SERVICIOS RÁPIDOS',
      title: 'TU CONTROL<br/>DE HORAS EXACTO',
      subtitle: 'Registrá tus jornadas diurnas, nocturnas y feriadas, importá planillas PDF con Google Gemini y conciliá tu pre-recibo quincenal al centavo.'
    },
    {
      kicker: 'CONCILIACIÓN VERIFICADA · $ 0,00 DE DIFERENCIA',
      title: 'TU PRE-RECIBO<br/>EN TIEMPO REAL',
      subtitle: 'Reproduce exactamente los recibos reales de 1.ª y 2.ª quincena ($ 289.219,00 y $ 95.892,00) con antigüedad Art. 51, presentismo Art. 50 y obra social Art. 92 ter.'
    },
    {
      kicker: 'INTELIGENCIA DOCUMENTAL · ESCALAS VERSIONADAS',
      title: 'CONVENIOS Y<br/>TURNOS EN PDF',
      subtitle: 'Subí tu planilla de horarios o la escala oficial del sindicato: la IA transcribe, el motor normativo calcula en centavos y vos confirmás cada cambio.'
    }
  ];

  function renderHeroLanding() {
    const slide = HERO_SLIDES[ui.heroSlide % HERO_SLIDES.length];
    return `
      <div class="hero-landing">
        <header class="hero-topbar">
          <div class="brand-wordmark">
            SIGCH <small>v1.0</small>
          </div>
          <nav class="hero-nav" aria-label="Navegación rápida">
            <button onclick="SIGCHApp.quickLogin(2, 'tablero')">Inicio</button>
            <button onclick="SIGCHApp.quickLogin(2, 'jornadas')">Jornadas</button>
            <button onclick="SIGCHApp.quickLogin(2, 'liquidaciones')">Pre-Recibo</button>
            <button onclick="SIGCHApp.quickLogin(2, 'convenio')">Convenio</button>
            <button onclick="SIGCHApp.quickLogin(2, 'feriados')">Feriados</button>
            <button onclick="SIGCHApp.quickLogin(1, 'usuarios')">Admin</button>
          </nav>
          <button class="hero-menu-btn" onclick="SIGCHApp.quickLogin(2, 'tablero')" title="Ingresar al sistema" aria-label="Ingresar">
            &#9776;
          </button>
        </header>

        <section class="hero-body">
          <aside class="hero-left-rail" aria-label="Accesos rápidos">
            <div class="rail-line"></div>
            <button title="Tablero" onclick="SIGCHApp.quickLogin(2, 'tablero')">01</button>
            <button title="Jornadas" onclick="SIGCHApp.quickLogin(2, 'jornadas')">02</button>
            <button title="Pre-Recibo" onclick="SIGCHApp.quickLogin(2, 'liquidaciones')">03</button>
            <button title="Convenio" onclick="SIGCHApp.quickLogin(2, 'convenio')">04</button>
            <div class="rail-line"></div>
          </aside>

          <div class="hero-content">
            <div class="hero-kicker">${slide.kicker}</div>
            <h1 class="hero-title">${slide.title}</h1>
            <p class="hero-subtitle">${slide.subtitle}</p>
            <div class="hero-actions">
              <button class="btn-editorial" onclick="SIGCHApp.quickLogin(2, 'tablero')">
                MÁS DETALLES · ENTRAR
              </button>
              <button class="btn-editorial" style="padding:14px 20px" onclick="SIGCHApp.openInstallAppModal()">
                &#8681; APP &amp; ÍCONO
              </button>
              <button class="hero-play-ring" onclick="SIGCHApp.quickLogin(2, 'liquidaciones')" title="Abrir Pre-Recibo Conciliado">
                <span>&#9654;</span>
              </button>
            </div>
          </div>

          <div class="hero-right-stage">
            <div class="hero-login-card">
              <span class="micro-label" style="color:var(--amber-glow)">Acceso Privado · Sesión Segura</span>
              <h2>Iniciar Sesión</h2>
              <p style="font-size:12px; color:var(--ink-muted); margin:0 0 18px">
                Mockup interactivo completo con CRUD persistente y motor salarial CCT 329/2000.
              </p>
              <form id="login-form" onsubmit="SIGCHApp.handleLogin(event)">
                <div class="form-field" style="margin-bottom:12px">
                  <label for="login-email">Correo electrónico</label>
                  <input id="login-email" class="form-control" type="email" value="trabajador@sigch.test" required />
                </div>
                <div class="form-field" style="margin-bottom:14px">
                  <label for="login-pass">Contraseña</label>
                  <input id="login-pass" class="form-control" type="password" value="Trabajador1234!" required />
                </div>
                <div id="login-err" class="field-error hidden" style="margin-bottom:10px"></div>
                <button type="submit" class="btn-editorial-amber" style="width:100%; margin-bottom:12px">
                  Ingresar al Panel
                </button>
              </form>
              <div style="border-top:1px solid var(--border-hairline); padding-top:12px; display:grid; grid-template-columns:1fr 1fr; gap:8px">
                <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.quickLogin(2, 'tablero')">Demo Trabajador</button>
                <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.quickLogin(1, 'tablero')">Demo Admin</button>
              </div>
            </div>
          </div>

          <aside class="hero-right-rail" aria-hidden="true">
            <span class="vertical-text">VER DETALLES</span>
            <div class="down-arrow"></div>
          </aside>
        </section>

        <footer class="hero-footer-strip">
          <div class="hero-metrics-strip">
            <div class="hero-metric-item">
              <div class="val mono">$ 289.219,00</div>
              <div class="lbl">1.ª Quincena Oct · Dif $ 0,00</div>
            </div>
            <div class="hero-metric-item">
              <div class="val mono">$ 95.892,00</div>
              <div class="lbl">2.ª Quincena Oct · Dif $ 0,00</div>
            </div>
            <div class="hero-metric-item">
              <div class="val mono">16 Categorías</div>
              <div class="lbl">Escala Oficial Nov 2026</div>
            </div>
          </div>

          <div class="white-arrow-box" aria-label="Cambiar presentación">
            <button onclick="SIGCHApp.changeHeroSlide(-1)" title="Anterior">&larr;</button>
            <span class="box-label">0${ui.heroSlide + 1} / 0${HERO_SLIDES.length}</span>
            <button onclick="SIGCHApp.changeHeroSlide(1)" title="Siguiente">&rarr;</button>
          </div>
        </footer>
      </div>
    `;
  }

  // ==========================================================================
  // SHELL DE APLICACIÓN AUTENTICADA
  // ==========================================================================
  function renderAppShell() {
    const u = currentUser();
    const alertas = calcularAlertasInApp();
    const navItems = [
      { id: 'tablero', label: 'Inicio' },
      { id: 'jornadas', label: 'Jornadas' },
      { id: 'liquidaciones', label: 'Liquidaciones' },
      { id: 'convenio', label: 'Convenio' },
      { id: 'feriados', label: 'Feriados' },
      ...(isAdmin() ? [{ id: 'usuarios', label: 'Usuarios' }] : []),
      { id: 'perfil', label: 'Perfil' }
    ];

    let pageContent = '';
    if (ui.route === 'tablero') pageContent = renderTablero();
    else if (ui.route === 'jornadas') pageContent = renderJornadas();
    else if (ui.route === 'liquidaciones') pageContent = renderLiquidaciones();
    else if (ui.route === 'convenio') pageContent = renderConvenio();
    else if (ui.route === 'feriados') pageContent = renderFeriados();
    else if (ui.route === 'usuarios') pageContent = renderUsuarios();
    else if (ui.route === 'perfil') pageContent = renderPerfil();

    return `
      <div class="app-shell">
        <header class="app-topbar no-print">
          <div style="display:flex; align-items:center; gap:20px">
            <button onclick="SIGCHApp.navigate('tablero')" style="background:none;border:none;cursor:pointer;padding:0" class="brand-wordmark">
              SIGCH <small>CCT 329/2000</small>
            </button>
          </div>

          <nav class="app-nav-links" aria-label="Módulos SIGCH">
            ${navItems.map((it) => `
              <button class="app-nav-btn ${ui.route === it.id ? 'active' : ''}" onclick="SIGCHApp.navigate('${it.id}')">
                ${it.label}
              </button>
            `).join('')}
          </nav>

          <div class="app-topbar-right">
            <div class="role-pill-switch" title="Cambiar de rol para probar permisos Admin vs Trabajador">
              <button class="${!isAdmin() ? 'active' : ''}" onclick="SIGCHApp.switchRole(2)">Trabajador</button>
              <button class="${isAdmin() ? 'active' : ''}" onclick="SIGCHApp.switchRole(1)">Admin</button>
            </div>

            <button class="icon-btn" onclick="SIGCHApp.openInstallAppModal()" title="Instalar App en celular / Descargar Ícono" aria-label="Instalar App y Descargar Ícono">
              &#8681;
            </button>

            <button class="icon-btn" onclick="SIGCHApp.openAlertasSheet()" title="Centro de Alertas" aria-label="Alertas">
              &#128276;
              ${alertas.length > 0 ? `<span class="alert-badge-count">${alertas.length}</span>` : ''}
            </button>

            <button class="icon-btn" onclick="SIGCHApp.logout()" title="Volver a portada / Salir (${escapeHtml(u.nombre)})" aria-label="Salir">
              &#8618;
            </button>
          </div>
        </header>

        <main class="app-main">
          ${pageContent}
        </main>

        <!-- Barra inferior móvil (Sección 4: 4 accesos + Más) -->
        <nav class="mobile-bottom-bar no-print" aria-label="Navegación móvil">
          <button class="${ui.route === 'tablero' ? 'active' : ''}" onclick="SIGCHApp.navigate('tablero')">
            <span>&#9635;</span><span>Inicio</span>
          </button>
          <button class="${ui.route === 'jornadas' && ui.jornadasTab === 'importar' ? 'active' : ''}" onclick="SIGCHApp.navigate('jornadas', { jornadasTab: 'importar' })">
            <span>&#8679;</span><span>Subir PDF</span>
          </button>
          <button class="${ui.route === 'liquidaciones' ? 'active' : ''}" onclick="SIGCHApp.navigate('liquidaciones')">
            <span>&#9776;</span><span>Pre-Recibo</span>
          </button>
          <button class="${ui.route === 'convenio' ? 'active' : ''}" onclick="SIGCHApp.navigate('convenio')">
            <span>&#167;</span><span>Convenio</span>
          </button>
          <button onclick="SIGCHApp.openMobileMoreSheet()">
            <span>&hellip;</span><span>Más</span>
          </button>
        </nav>
      </div>
    `;
  }

  // ==========================================================================
  // 2. TABLERO INTERACTIVO (RF-T1..T4, RF-A1)
  // ==========================================================================
  function construirDatosMes(uid, periodo) {
    const numDias = E.diasEnMes(periodo);
    const escala = E.resolverEscalaVigente(state.escalas, periodo);
    const perfil = state.perfiles[uid];
    const dias = [];

    for (let d = 1; d <= numDias; d++) {
      const fecha = `${periodo}-${String(d).padStart(2, '0')}`;
      const fer = E.esFechaFeriadoConRecargo(fecha, state.feriados);
      const jDia = state.jornadas
        .filter((j) => j.usuarioId === uid && j.fecha === fecha)
        .sort((a, b) => (a.inicio || '').localeCompare(b.inicio || ''));

      let minTot = 0, minNoct = 0, minFer = 0, minAdic = 0, impDia = 0;
      for (const j of jDia) {
        if (j.tipo === 'trabajada') {
          minTot += j.minutosTotales;
          minNoct += j.minutosNocturnos;
          minFer += j.minutosFeriado;
          minAdic += j.minutosAdicionales;
          impDia += E.calcularImporteEstimadoDia(j, escala, perfil, periodo);
        }
      }
      // Para la barra apilada no duplicamos la altura total: segmentamos el total diario
      const hFer = +(minFer / 60).toFixed(2);
      const hNoct = +(Math.min(minNoct, Math.max(0, minTot - minFer)) / 60).toFixed(2);
      const hAdic = +(Math.min(minAdic, Math.max(0, minTot - minFer - minNoct)) / 60).toFixed(2);
      const hCom = +(Math.max(0, (minTot / 60) - hFer - hNoct - hAdic)).toFixed(2);

      dias.push({
        fecha,
        dia: d,
        diaSemana: E.nombreDiaSemana(fecha),
        diaCorto: E.DIAS_CORTO[E.diaSemanaNumero(fecha)],
        quincena: d <= 15 ? 1 : 2,
        esFeriado: fer.esFeriado,
        nombreFeriado: fer.nombre,
        horasComunes: hCom,
        horasNocturnas: hNoct,
        horasFeriado: hFer,
        horasAdicionales: hAdic,
        horasTotal: +(minTot / 60).toFixed(2),
        importeEstimado: impDia,
        jornadas: jDia
      });
    }
    return dias;
  }

  function renderTablero() {
    const uid = state.currentUserId;
    const mes = state.selectedMonth;
    const anio = Number(mes.slice(0, 4));
    const perfil = currentPerfil();
    const escala = E.resolverEscalaVigente(state.escalas, mes);
    const aggMes = agregarJornadasPeriodo(uid, mes, 'mensual');
    const calcQ1 = calcularLiquidacionViva(uid, mes, 'q1', 'auto');
    const calcQ2 = calcularLiquidacionViva(uid, mes, 'q2', 'auto');
    const diasMes = construirDatosMes(uid, mes);
    const ant = perfil && escala
      ? E.calcularAntiguedad(perfil.fechaIngreso, mes, escala.parametros.pctAntiguedadPorAnio, escala.parametros.aniosMinimosAntiguedad)
      : { aniosCumplidos: 0, porcentajeBp: 0 };

    // Si hay liquidaciones cerradas de Q1 o Q2 en este mes, mostrar su neto real congelado
    const liqQ1Cerr = state.liquidaciones.find((l) => l.usuarioId === uid && l.periodo === mes && l.tipo === 'q1' && l.estado === 'cerrada');
    const liqQ2Cerr = state.liquidaciones.find((l) => l.usuarioId === uid && l.periodo === mes && l.tipo === 'q2' && l.estado === 'cerrada');
    const netoQ1 = liqQ1Cerr ? liqQ1Cerr.snapshot.totales.neto : (calcQ1 ? calcQ1.totales.neto : 0);
    const netoQ2 = liqQ2Cerr ? liqQ2Cerr.snapshot.totales.neto : (calcQ2 ? calcQ2.totales.neto : 0);

    const puestoInfo = escala && perfil ? E.buscarFilaPuesto(escala, perfil.codigoPuesto) : null;

    return `
      <section class="page-banner">
        <div>
          <span class="micro-label" style="color:var(--amber-glow)">
            Tablero Laboral · ${escapeHtml(currentUser().nombre)} · ${puestoInfo ? `${puestoInfo.puesto.nombre} (Cód. ${puestoInfo.puesto.codigo})` : 'Sin puesto'}
          </span>
          <h1>${E.formatearPeriodo(mes)}</h1>
          <p>
            Escala aplicada: <strong>${escala ? escapeHtml(escala.nombre) : 'Sin escala vigente'}</strong>.
            Hacé clic en cualquier barra diaria para abrir el detalle, editar o cargar una jornada.
          </p>
        </div>

        <div class="page-banner-actions">
          <div class="month-stepper">
            <button onclick="SIGCHApp.shiftMonth(-1)" title="Mes anterior" aria-label="Mes anterior">&larr;</button>
            <div class="month-label">${E.formatearPeriodo(mes)}</div>
            <button onclick="SIGCHApp.shiftMonth(1)" title="Mes siguiente" aria-label="Mes siguiente">&rarr;</button>
          </div>
          <button class="btn btn-amber" onclick="SIGCHApp.openJornadaModal(null, '${mes}-15')">+ Nueva Jornada</button>
          <button class="btn" onclick="SIGCHApp.navigate('jornadas', { jornadasTab: 'importar' })">Subir PDF IA</button>
        </div>
      </section>

      ${renderCategoriaMcBar(mes)}

      <!-- KPIs Bento Grid (RF-T1) -->
      <section class="kpi-grid">
        <div class="kpi-card accent-teal">
          <span class="micro-label">Horas Totales del Mes</span>
          <div class="kpi-value">${E.formatearHoras(aggMes.centesimasTotales)}</div>
          <div class="kpi-sub">${aggMes.jornadasTrabajadas} días trabajados · ${E.formatearMinutos(aggMes.minutosTotales)}</div>
        </div>

        <div class="kpi-card accent-amber">
          <span class="micro-label">Estimado 1.ª Quincena</span>
          <div class="kpi-value">${E.formatearPesos(netoQ1)}</div>
          <div class="kpi-sub">${liqQ1Cerr ? 'Liquidación cerrada · Conciliada' : 'Cálculo vivo (días 1 al 15)'}</div>
        </div>

        <div class="kpi-card accent-emerald">
          <span class="micro-label">Estimado 2.ª Quincena</span>
          <div class="kpi-value">${E.formatearPesos(netoQ2)}</div>
          <div class="kpi-sub">${liqQ2Cerr ? 'Liquidación cerrada · Conciliada' : 'Incluye Presentismo y Obra Social'}</div>
        </div>

        <div class="kpi-card accent-indigo">
          <span class="micro-label">Antigüedad & Presentismo</span>
          <div class="kpi-value">${E.formatearPorcentajeBp(ant.porcentajeBp)}</div>
          <div class="kpi-sub">
            ${ant.aniosCumplidos} años · Presentismo:
            <strong style="color:${aggMes.tieneInasistenciaOIncumplidaMes ? 'var(--danger)' : 'var(--emerald-ok)'}">
              ${aggMes.tieneInasistenciaOIncumplidaMes ? 'En riesgo' : 'OK (14%)'}
            </strong>
          </div>
        </div>
      </section>

      <!-- Sub-métricas desglose -->
      <section class="kpi-grid" style="margin-bottom:22px">
        <div class="kpi-card">
          <span class="micro-label">Horas Nocturnas (21–06)</span>
          <div class="kpi-value" style="font-size:18px; color:#beb2e3">${E.formatearHoras(aggMes.centesimasNocturnas)}</div>
          <div class="kpi-sub">Art. 54 + 13,33% recargo LCT Art. 200</div>
        </div>
        <div class="kpi-card">
          <span class="micro-label">Horas en Feriado</span>
          <div class="kpi-value" style="font-size:18px; color:var(--amber-glow)">${E.formatearHoras(aggMes.centesimasFeriado)}</div>
          <div class="kpi-sub">Recargo +150% Art. 63 CCT</div>
        </div>
        <div class="kpi-card">
          <span class="micro-label">Horas Adicionales</span>
          <div class="kpi-value" style="font-size:18px; color:#8ad1af">${E.formatearHoras(aggMes.centesimasAdicionales50 + aggMes.centesimasAdicionales100)}</div>
          <div class="kpi-sub">Recargo 50% / 100% LCT Art. 201</div>
        </div>
        <div class="kpi-card">
          <span class="micro-label">Total Neto Mensual Est.</span>
          <div class="kpi-value" style="font-size:18px; color:var(--stark-white)">${E.formatearPesos(netoQ1 + netoQ2)}</div>
          <div class="kpi-sub">Suma 1.ª Q + 2.ª Q · <a href="#" style="color:var(--amber-glow); text-decoration:underline" onclick="event.preventDefault(); SIGCHApp.navigate('liquidaciones', { liqTab: 'simulador' })">Simular</a></div>
        </div>
      </section>

      <!-- Barra Mensual Interactiva (RF-T2) -->
      <section class="card" style="margin-bottom:20px">
        <div class="card-header">
          <div>
            <span class="micro-label">Barra Mensual Interactiva · Clic en un día para detalle y CRUD</span>
            <h2 class="card-title">Distribución Diaria — ${E.formatearHoras(aggMes.centesimasTotales)} totales</h2>
          </div>
          <div class="toolbar-group">
            <div class="legend-inline">
              <span><i class="legend-dot" style="background:#5f949b"></i>Comunes</span>
              <span><i class="legend-dot" style="background:#8c7db8"></i>Nocturnas</span>
              <span><i class="legend-dot" style="background:#e0b063"></i>Feriado</span>
              <span><i class="legend-dot" style="background:#5ca684"></i>Adicionales</span>
            </div>
            <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.toggleAccessibleDays()">
              ${ui.showAccessibleDays ? 'Ocultar lista accesible' : 'Ver lista accesible'}
            </button>
          </div>
        </div>

        <div class="chart-scroll-mobile">
          <div class="chart-scroll-inner">
            <canvas id="chart-mensual" aria-label="Gráfico apilado de horas trabajadas por día del mes"></canvas>
          </div>
        </div>

        ${ui.showAccessibleDays ? `
          <div style="margin-top:18px; border-top:1px solid var(--border-hairline); padding-top:14px">
            <div class="micro-label" style="margin-bottom:10px">Alternativa accesible por teclado (RF-T4) — Seleccioná un día</div>
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(110px, 1fr)); gap:8px">
              ${diasMes.map((d) => `
                <button class="btn btn-sm ${d.horasTotal > 0 ? 'btn-ghost' : ''}"
                  style="flex-direction:column; gap:2px; padding:8px; border-color:${d.esFeriado ? 'var(--amber-glow)' : 'var(--border-hairline)'}"
                  onclick="SIGCHApp.openDetalleDiaSheet('${d.fecha}')">
                  <span style="font-size:10px; color:${d.esFeriado ? 'var(--amber-glow)' : 'var(--ink-muted)'}">${d.diaCorto} ${String(d.dia).padStart(2, '0')} ${d.esFeriado ? '★' : ''}</span>
                  <span class="mono" style="font-size:12px">${d.horasTotal > 0 ? d.horasTotal.toFixed(1).replace('.', ',') + ' h' : '—'}</span>
                </button>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </section>

      <!-- Barra Anual + Accesos directos -->
      <section class="grid-sidebar-split">
        <div class="card">
          <div class="card-header">
            <div>
              <span class="micro-label">Evolución Anual ${anio} · Clic en un mes para navegar</span>
              <h2 class="card-title">Horas Trabajadas por Mes</h2>
            </div>
          </div>
          <div class="chart-container-sm">
            <canvas id="chart-anual" aria-label="Horas trabajadas por mes del año"></canvas>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <span class="micro-label">Atajos & Conciliación</span>
              <h2 class="card-title">Acciones Rápidas</h2>
            </div>
          </div>
          <div style="display:flex; flex-direction:column; gap:10px">
            <button class="btn btn-primary" style="justify-content:space-between" onclick="SIGCHApp.selectMonthAndGo('2026-10', 'liquidaciones')">
              <span>Ver Recibos Reales Oct 2026</span><span>&rarr;</span>
            </button>
            <button class="btn" style="justify-content:space-between" onclick="SIGCHApp.navigate('jornadas', { jornadasTab: 'importar' })">
              <span>Importar Horarios PDF (Gemini IA)</span><span>&rarr;</span>
            </button>
            <button class="btn" style="justify-content:space-between" onclick="SIGCHApp.navigate('liquidaciones', { liqTab: 'simulador' })">
              <span>Abrir Simulador de Pre-Recibo</span><span>&rarr;</span>
            </button>
            <button class="btn" style="justify-content:space-between" onclick="SIGCHApp.navigate('convenio')">
              <span>Consultar Escala CCT 329/2000</span><span>&rarr;</span>
            </button>
            <button class="btn btn-ghost" style="justify-content:space-between" onclick="SIGCHApp.openAlertasSheet()">
              <span>Centro de Alertas (${calcularAlertasInApp().length})</span><span>&rarr;</span>
            </button>
          </div>
        </div>
      </section>
    `;
  }

  function mountTableroCharts() {
    if (ui.route !== 'tablero' || typeof Chart === 'undefined') return;
    const uid = state.currentUserId;
    const mes = state.selectedMonth;
    const anio = Number(mes.slice(0, 4));
    const diasMes = construirDatosMes(uid, mes);

    if (ui.chartMensual) { ui.chartMensual.destroy(); ui.chartMensual = null; }
    if (ui.chartAnual) { ui.chartAnual.destroy(); ui.chartAnual = null; }

    // Plugin vertical divider entre Q1 (día 15) y Q2 (día 16)
    const quincenaDividerPlugin = {
      id: 'quincenaDivider',
      afterDraw(chart) {
        const { ctx, chartArea, scales } = chart;
        if (!scales.x || diasMes.length < 16) return;
        const x15 = scales.x.getPixelForValue(14);
        const x16 = scales.x.getPixelForValue(15);
        const xMid = (x15 + x16) / 2;
        ctx.save();
        ctx.beginPath();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(224, 176, 99, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.moveTo(xMid, chartArea.top);
        ctx.lineTo(xMid, chartArea.bottom);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#e0b063';
        ctx.font = '500 9px Montserrat, sans-serif';
        ctx.fillText('1.ª QUINCENA', chartArea.left + 8, chartArea.top + 12);
        ctx.fillText('2.ª QUINCENA', xMid + 8, chartArea.top + 12);
        ctx.restore();
      }
    };

    const ctxM = document.getElementById('chart-mensual');
    if (ctxM) {
      ui.chartMensual = new Chart(ctxM, {
        type: 'bar',
        data: {
          labels: diasMes.map((d) => `${String(d.dia).padStart(2, '0')}${d.esFeriado ? ' ★' : ''}`),
          datasets: [
            { label: 'Comunes', data: diasMes.map((d) => d.horasComunes), backgroundColor: '#5f949b', borderRadius: 0 },
            { label: 'Nocturnas', data: diasMes.map((d) => d.horasNocturnas), backgroundColor: '#8c7db8', borderRadius: 0 },
            { label: 'Feriado', data: diasMes.map((d) => d.horasFeriado), backgroundColor: '#e0b063', borderRadius: 0 },
            { label: 'Adicionales', data: diasMes.map((d) => d.horasAdicionales), backgroundColor: '#5ca684', borderRadius: 0 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          onClick: (_, elements) => {
            if (elements.length > 0) {
              const idx = elements[0].index;
              openDetalleDiaSheet(diasMes[idx].fecha);
            }
          },
          onHover: (event, elements) => {
            event.native.target.style.cursor = elements.length ? 'pointer' : 'default';
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#10181a',
              borderColor: 'rgba(224,176,99,0.5)',
              borderWidth: 1,
              titleFont: { family: 'Montserrat', size: 12 },
              bodyFont: { family: 'JetBrains Mono', size: 11 },
              callbacks: {
                title: (items) => {
                  const d = diasMes[items[0].dataIndex];
                  return `${d.diaCorto} ${E.formatearFecha(d.fecha)}${d.esFeriado ? ' · FERIADO: ' + d.nombreFeriado : ''}`;
                },
                afterBody: (items) => {
                  const d = diasMes[items[0].dataIndex];
                  return [
                    `Total: ${d.horasTotal.toFixed(2).replace('.', ',')} h`,
                    `Estimado: ${E.formatearPesos(d.importeEstimado)}`,
                    `Clic para abrir detalle y editar`
                  ];
                }
              }
            }
          },
          scales: {
            x: {
              stacked: true,
              grid: { color: 'rgba(244,245,242,0.04)' },
              ticks: {
                color: (c) => (diasMes[c.index]?.esFeriado ? '#e0b063' : '#9daead'),
                font: { family: 'JetBrains Mono', size: 10 }
              }
            },
            y: {
              stacked: true,
              beginAtZero: true,
              suggestedMax: 10,
              grid: { color: 'rgba(244,245,242,0.07)' },
              ticks: {
                color: '#7b9092',
                font: { family: 'JetBrains Mono', size: 10 },
                callback: (v) => `${v}h`
              }
            }
          }
        },
        plugins: [quincenaDividerPlugin]
      });
    }

    // Gráfico anual
    const ctxA = document.getElementById('chart-anual');
    if (ctxA) {
      const mesesData = [];
      for (let m = 1; m <= 12; m++) {
        const per = `${anio}-${String(m).padStart(2, '0')}`;
        const agg = agregarJornadasPeriodo(uid, per, 'mensual');
        mesesData.push({ periodo: per, label: E.MESES[m - 1].slice(0, 3).toUpperCase(), horas: +(agg.centesimasTotales / 100).toFixed(2) });
      }
      ui.chartAnual = new Chart(ctxA, {
        type: 'bar',
        data: {
          labels: mesesData.map((x) => x.label),
          datasets: [{
            label: 'Horas',
            data: mesesData.map((x) => x.horas),
            backgroundColor: mesesData.map((x) => x.periodo === mes ? '#e0b063' : 'rgba(95, 148, 155, 0.55)'),
            borderColor: mesesData.map((x) => x.periodo === mes ? '#f7f7f4' : '#5f949b'),
            borderWidth: 1
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          onClick: (_, elements) => {
            if (elements.length > 0) {
              state.selectedMonth = mesesData[elements[0].index].periodo;
              guardarEstado();
              render();
            }
          },
          onHover: (event, elements) => {
            event.native.target.style.cursor = elements.length ? 'pointer' : 'default';
          },
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { display: false }, ticks: { color: '#9daead', font: { family: 'Montserrat', size: 10 } } },
            y: { beginAtZero: true, grid: { color: 'rgba(244,245,242,0.06)' }, ticks: { color: '#7b9092', font: { family: 'JetBrains Mono', size: 10 }, callback: (v) => `${v}h` } }
          }
        }
      });
    }
  }

  // Sheet de Detalle del Día (al hacer clic en la barra mensual)
  function openDetalleDiaSheet(fechaISO) {
    const uid = state.currentUserId;
    const periodo = fechaISO.slice(0, 7);
    const fer = E.esFechaFeriadoConRecargo(fechaISO, state.feriados);
    const cerrado = esFechaEnPeriodoCerrado(fechaISO, uid);
    const escala = E.resolverEscalaVigente(state.escalas, periodo);
    const perfil = currentPerfil();
    const list = state.jornadas
      .filter((j) => j.usuarioId === uid && j.fecha === fechaISO)
      .sort((a, b) => (a.inicio || '').localeCompare(b.inicio || ''));

    const totalEst = list.reduce((s, j) => s + E.calcularImporteEstimadoDia(j, escala, perfil, periodo), 0);

    openSheet(`
      <div class="modal-header">
        <div>
          <span class="micro-label">${E.nombreDiaSemana(fechaISO)} · ${cerrado ? 'Período cerrado' : 'Período abierto'}</span>
          <h3>${E.formatearFecha(fechaISO)}</h3>
        </div>
        <button class="icon-btn" onclick="SIGCHApp.closeSheet()" aria-label="Cerrar">&times;</button>
      </div>
      <div class="sheet-body">
        ${fer.esFeriado ? `
          <div class="card" style="margin-bottom:16px; border-color:var(--amber-glow); background:var(--amber-soft); padding:14px">
            <span class="micro-label" style="color:var(--amber-glow)">Feriado detectado</span>
            <div style="font-weight:600; margin-top:4px">${escapeHtml(fer.nombre)}</div>
            <div class="field-hint">${fer.aplicaRecargo ? 'Aplica recargo +150% Art. 63 CCT 329/2000' : 'Día no laborable (sin recargo obligatorio)'}</div>
          </div>
        ` : ''}

        <div class="card" style="margin-bottom:18px; padding:16px">
          <span class="micro-label">Importe Bruto Estimado del Día</span>
          <div class="kpi-value" style="margin:6px 0 0">${E.formatearPesos(totalEst)}</div>
          <div class="field-hint">Incluye básicas, nocturnidad, feriado, adicionales, antigüedad y no rem. (sin presentismo ni retenciones).</div>
        </div>

        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px">
          <span class="micro-label">Jornadas registradas (${list.length})</span>
          ${!cerrado ? `<button class="btn btn-sm btn-amber" onclick="SIGCHApp.closeSheet(); SIGCHApp.openJornadaModal(null, '${fechaISO}')">+ Agregar</button>` : '<span class="badge badge-amber">Cerrada</span>'}
        </div>

        ${list.length === 0 ? `
          <div class="card" style="text-align:center; padding:28px; color:var(--ink-muted)">
            No hay jornadas registradas para este día.
          </div>
        ` : list.map((j) => `
          <div class="card" style="margin-bottom:12px; padding:16px">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px">
              <strong>${j.tipo === 'trabajada' ? `${j.inicio} – ${j.fin}${j.cruzaMedianoche ? ' (+1d)' : ''}` : labelTipoJornada(j.tipo)}</strong>
              <span class="badge ${j.origen === 'pdf_ia' ? 'badge-indigo' : 'badge-teal'}">${j.origen === 'pdf_ia' ? 'PDF IA' : 'Manual'}</span>
            </div>
            ${j.tipo === 'trabajada' ? `
              ${j.programadoInicio && j.programadoFin && (j.programadoInicio !== j.inicio || j.programadoFin !== j.fin) ? `
                <div style="font-size:11.5px; color:var(--ink-muted); margin-bottom:6px">
                  Planilla PDF: <span class="mono">${j.programadoInicio} – ${j.programadoFin}</span> &rarr; Real: <strong class="mono" style="color:var(--ink-primary)">${j.inicio} – ${j.fin}</strong>
                </div>
              ` : ''}
              <div style="display:grid; grid-template-columns:repeat(2,1fr); gap:6px; font-size:12px; color:var(--ink-secondary); margin-bottom:10px">
                <div>Totales: <strong class="mono">${E.formatearMinutos(j.minutosTotales)}</strong></div>
                <div>Nocturnas: <strong class="mono">${E.formatearMinutos(j.minutosNocturnos)}</strong></div>
                <div>Feriado: <strong class="mono">${E.formatearMinutos(j.minutosFeriado)}</strong></div>
                <div>Extras: <strong class="mono" style="color:#8ad1af">${E.formatearMinutos(j.minutosAdicionales)}</strong></div>
              </div>
              ${(j.extrasAntesMin > 0 || j.extrasDespuesMin > 0 || j.gerenteAutoriza) ? `
                <div style="padding:8px 10px; margin-bottom:10px; background:rgba(92,166,132,0.1); border:1px solid rgba(92,166,132,0.3); font-size:11.5px">
                  ${j.extrasAntesMin > 0 ? `<span class="badge badge-emerald" style="margin-right:4px">+${j.extrasAntesMin} min antes</span>` : ''}
                  ${j.extrasDespuesMin > 0 ? `<span class="badge badge-emerald" style="margin-right:4px">+${j.extrasDespuesMin} min después</span>` : ''}
                  ${j.gerenteAutoriza ? `<div style="margin-top:5px; color:var(--ink-primary)">Gerente que pidió extras: <strong style="color:var(--amber-glow)">${escapeHtml(j.gerenteAutoriza)}</strong></div>` : ''}
                </div>
              ` : ''}
            ` : ''}
            ${j.observacion ? `<p style="font-size:12px; color:var(--ink-muted); margin:0 0 10px">${escapeHtml(j.observacion)}</p>` : ''}
            <div style="display:flex; justify-content:space-between; align-items:center; padding-top:8px; border-top:1px solid var(--border-hairline)">
              <span class="mono" style="color:var(--amber-glow); font-weight:600">${E.formatearPesos(E.calcularImporteEstimadoDia(j, escala, perfil, periodo))}</span>
              ${!cerrado ? `
                <div style="display:flex; gap:6px">
                  <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.closeSheet(); SIGCHApp.openJornadaModal(${j.id})">Editar</button>
                  <button class="btn btn-sm btn-danger" onclick="SIGCHApp.deleteJornada(${j.id})">Eliminar</button>
                </div>
              ` : '<span class="field-hint">Bloqueada por cierre</span>'}
            </div>
          </div>
        `).join('')}
      </div>
    `);
  }

  function openAlertasSheet() {
    const alertas = calcularAlertasInApp();
    openSheet(`
      <div class="modal-header">
        <div>
          <span class="micro-label">Alertas In-App · RF-A1</span>
          <h3>Centro de Alertas</h3>
        </div>
        <button class="icon-btn" onclick="SIGCHApp.closeSheet()" aria-label="Cerrar">&times;</button>
      </div>
      <div class="sheet-body">
        ${alertas.length === 0 ? `
          <div class="card" style="text-align:center; padding:32px; color:var(--ink-muted)">
            Sin alertas pendientes. Todo al día.
          </div>
        ` : alertas.map((a) => `
          <div class="card" style="margin-bottom:12px; border-left:3px solid var(--${a.nivel === 'danger' ? 'danger' : a.nivel === 'amber' ? 'amber-glow' : a.nivel === 'emerald' ? 'emerald-ok' : 'teal-accent'})">
            <div style="font-weight:600; margin-bottom:4px">${escapeHtml(a.titulo)}</div>
            <p style="font-size:12.5px; color:var(--ink-secondary); margin:0 0 12px">${escapeHtml(a.detalle)}</p>
            ${a.accion ? `<button class="btn btn-sm" onclick="SIGCHApp.navigate('${a.accion.route}')">${escapeHtml(a.accion.label)} &rarr;</button>` : ''}
          </div>
        `).join('')}
      </div>
    `);
  }

  function openMobileMoreSheet() {
    openSheet(`
      <div class="modal-header">
        <h3>Más Módulos</h3>
        <button class="icon-btn" onclick="SIGCHApp.closeSheet()">&times;</button>
      </div>
      <div class="sheet-body" style="display:flex; flex-direction:column; gap:10px">
        <button class="btn btn-amber" onclick="SIGCHApp.closeSheet(); SIGCHApp.openInstallAppModal()">&#8681; Instalar App / Descargar Ícono</button>
        <button class="btn" onclick="SIGCHApp.navigate('jornadas', { jornadasTab: 'lista' })">Listado de Jornadas</button>
        <button class="btn" onclick="SIGCHApp.navigate('feriados')">Calendario de Feriados</button>
        <button class="btn" onclick="SIGCHApp.navigate('perfil')">Mi Perfil Laboral</button>
        ${isAdmin() ? `<button class="btn btn-amber" onclick="SIGCHApp.navigate('usuarios')">Usuarios y Auditoría (Admin)</button>` : ''}
        <button class="btn btn-ghost" onclick="SIGCHApp.openAlertasSheet()">Centro de Alertas</button>
        <button class="btn btn-danger" onclick="SIGCHApp.logout()">Cerrar Sesión</button>
      </div>
    `);
  }

  // ==========================================================================
  // 3. JORNADAS — CRUD COMPLETO + IMPORTADOR PDF IA (RF-J1..J5, RF-H1..H6)
  // ==========================================================================
  function labelTipoJornada(t) {
    const map = {
      trabajada: 'Trabajada',
      franco: 'Franco',
      ausencia_injustificada: 'Ausencia injustif.',
      ausencia_justificada: 'Ausencia justif.',
      licencia_anual: 'Licencia anual'
    };
    return map[t] || t;
  }

  function badgeTipoJornada(t) {
    if (t === 'trabajada') return '<span class="badge badge-teal">Trabajada</span>';
    if (t === 'franco') return '<span class="badge">Franco</span>';
    if (t === 'licencia_anual') return '<span class="badge badge-emerald">Lic. anual</span>';
    return `<span class="badge badge-danger">${labelTipoJornada(t)}</span>`;
  }

  function renderJornadas() {
    const uid = state.currentUserId;
    const mes = state.selectedMonth;
    const escala = E.resolverEscalaVigente(state.escalas, mes);
    const perfil = currentPerfil();

    const jornadasMes = state.jornadas
      .filter((j) => j.usuarioId === uid && j.fecha.startsWith(mes))
      .filter((j) => ui.jornadaFilterTipo === 'todos' || j.tipo === ui.jornadaFilterTipo)
      .filter((j) => ui.jornadaFilterOrigen === 'todos' || j.origen === ui.jornadaFilterOrigen)
      .filter((j) => !ui.jornadaSearch || (j.observacion || '').toLowerCase().includes(ui.jornadaSearch.toLowerCase()) || (j.gerenteAutoriza || '').toLowerCase().includes(ui.jornadaSearch.toLowerCase()) || j.fecha.includes(ui.jornadaSearch))
      .sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.inicio || '').localeCompare(b.inicio || ''));

    const sumTot = jornadasMes.reduce((s, j) => s + j.minutosTotales, 0);
    const sumNoct = jornadasMes.reduce((s, j) => s + j.minutosNocturnos, 0);
    const sumFer = jornadasMes.reduce((s, j) => s + j.minutosFeriado, 0);
    const sumAdic = jornadasMes.reduce((s, j) => s + j.minutosAdicionales, 0);
    const sumImp = jornadasMes.reduce((s, j) => s + E.calcularImporteEstimadoDia(j, escala, perfil, mes), 0);

    return `
      <section class="page-banner">
        <div>
          <span class="micro-label" style="color:var(--amber-glow)">Módulo de Jornadas · Clasificador Automático + IA Gemini</span>
          <h1>Control de Jornadas</h1>
          <p>Alta, edición y baja de turnos con clasificación automática de nocturnidad (21:00–06:00), feriados Art. 63 y lectura inteligente de planillas PDF.</p>
        </div>
        <div class="page-banner-actions">
          <div class="month-stepper">
            <button onclick="SIGCHApp.shiftMonth(-1)">&larr;</button>
            <div class="month-label">${E.formatearPeriodo(mes)}</div>
            <button onclick="SIGCHApp.shiftMonth(1)">&rarr;</button>
          </div>
          <button class="btn btn-amber" onclick="SIGCHApp.openJornadaModal(null, '${mes}-15')">+ Nueva Jornada</button>
        </div>
      </section>

      ${renderCategoriaMcBar(mes)}

      <div class="tabs-bar">
        <button class="tab-btn ${ui.jornadasTab === 'lista' ? 'active' : ''}" onclick="SIGCHApp.setJornadasTab('lista')">
          Listado Mensual (${jornadasMes.length})
        </button>
        <button class="tab-btn ${ui.jornadasTab === 'importar' ? 'active' : ''}" onclick="SIGCHApp.setJornadasTab('importar')">
          Importar PDF de Horarios (Gemini IA)
        </button>
      </div>

      ${ui.jornadasTab === 'lista' ? `
        <div class="card">
          <div class="toolbar">
            <div class="toolbar-group">
              <select class="form-control" style="width:auto" onchange="SIGCHApp.setJornadaFilter('tipo', this.value)">
                <option value="todos" ${ui.jornadaFilterTipo === 'todos' ? 'selected' : ''}>Todos los tipos</option>
                <option value="trabajada" ${ui.jornadaFilterTipo === 'trabajada' ? 'selected' : ''}>Trabajada</option>
                <option value="franco" ${ui.jornadaFilterTipo === 'franco' ? 'selected' : ''}>Franco</option>
                <option value="ausencia_justificada" ${ui.jornadaFilterTipo === 'ausencia_justificada' ? 'selected' : ''}>Ausencia justificada</option>
                <option value="ausencia_injustificada" ${ui.jornadaFilterTipo === 'ausencia_injustificada' ? 'selected' : ''}>Ausencia injustificada</option>
                <option value="licencia_anual" ${ui.jornadaFilterTipo === 'licencia_anual' ? 'selected' : ''}>Licencia anual</option>
              </select>
              <select class="form-control" style="width:auto" onchange="SIGCHApp.setJornadaFilter('origen', this.value)">
                <option value="todos" ${ui.jornadaFilterOrigen === 'todos' ? 'selected' : ''}>Todos los orígenes</option>
                <option value="manual" ${ui.jornadaFilterOrigen === 'manual' ? 'selected' : ''}>Manual</option>
                <option value="pdf_ia" ${ui.jornadaFilterOrigen === 'pdf_ia' ? 'selected' : ''}>PDF IA</option>
              </select>
              <input class="form-control" style="width:230px" type="search" placeholder="Buscar fecha, gerente u obs..."
                value="${escapeHtml(ui.jornadaSearch)}" oninput="SIGCHApp.setJornadaFilter('search', this.value)" />
            </div>
            <div class="toolbar-group">
              <button class="btn btn-sm" onclick="SIGCHApp.setJornadasTab('importar')">&#8679; Importar PDF</button>
            </div>
          </div>

          <div class="table-wrap desktop-only">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Fecha / Día</th>
                  <th>Franja (Real / Planilla)</th>
                  <th>Tipo</th>
                  <th class="text-right">Totales</th>
                  <th class="text-right">Nocturnas</th>
                  <th class="text-right">Feriado</th>
                  <th>Extras &amp; Gerente</th>
                  <th>Origen</th>
                  <th class="text-right">Est. Día</th>
                  <th>Estado</th>
                  <th class="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                ${jornadasMes.length === 0 ? `
                  <tr><td colspan="11" class="text-center" style="padding:36px; color:var(--ink-muted)">
                    No hay jornadas en ${E.formatearPeriodo(mes)} con los filtros actuales.
                    <div style="margin-top:12px">
                      <button class="btn btn-sm btn-amber" onclick="SIGCHApp.openJornadaModal(null, '${mes}-01')">+ Cargar primera jornada</button>
                    </div>
                  </td></tr>
                ` : jornadasMes.map((j) => {
                  const cerrado = esFechaEnPeriodoCerrado(j.fecha, uid);
                  const imp = E.calcularImporteEstimadoDia(j, escala, perfil, mes);
                  const tienePlanillaDistinta = j.programadoInicio && j.programadoFin && (j.programadoInicio !== j.inicio || j.programadoFin !== j.fin);
                  return `
                    <tr class="${j.esFeriado ? 'highlight-row' : ''}">
                      <td>
                        <div class="mono" style="font-weight:500">${E.formatearFecha(j.fecha)}</div>
                        <div style="font-size:11px; color:var(--ink-muted); text-transform:capitalize">
                          ${j.diaSemana}${j.esFeriado ? ` · <span style="color:var(--amber-glow)">★ Feriado</span>` : ''}
                        </div>
                      </td>
                      <td class="mono">
                        ${j.tipo === 'trabajada' ? `<div>${j.inicio}–${j.fin}${j.cruzaMedianoche ? ' <span class="badge badge-indigo">+1d</span>' : ''}</div>` : '—'}
                        ${tienePlanillaDistinta ? `<div style="font-size:10.5px; color:var(--ink-muted)">Planilla: ${j.programadoInicio}–${j.programadoFin}</div>` : ''}
                        ${j.incumplida ? '<div><span class="badge badge-danger">Incumplida</span></div>' : ''}
                      </td>
                      <td>${badgeTipoJornada(j.tipo)}</td>
                      <td class="text-right mono">${j.minutosTotales ? E.formatearMinutos(j.minutosTotales) : '—'}</td>
                      <td class="text-right mono" style="color:#beb2e3">${j.minutosNocturnos ? E.formatearMinutos(j.minutosNocturnos) : '—'}</td>
                      <td class="text-right mono" style="color:var(--amber-glow)">${j.minutosFeriado ? E.formatearMinutos(j.minutosFeriado) : '—'}</td>
                      <td style="font-size:11.5px">
                        ${j.minutosAdicionales ? `<div class="mono" style="color:#8ad1af; font-weight:600">+${E.formatearMinutos(j.minutosAdicionales)}</div>` : '<span style="color:var(--ink-muted)">—</span>'}
                        ${j.extrasAntesMin > 0 ? `<div style="font-size:10.5px; color:var(--ink-secondary)">Entró ${j.extrasAntesMin}m antes</div>` : ''}
                        ${j.extrasDespuesMin > 0 ? `<div style="font-size:10.5px; color:var(--ink-secondary)">Quedó ${j.extrasDespuesMin}m desp.</div>` : ''}
                        ${j.gerenteAutoriza ? `<div style="font-size:10.5px; color:var(--amber-glow)">Gerente: ${escapeHtml(j.gerenteAutoriza)}</div>` : ''}
                      </td>
                      <td><span class="badge ${j.origen === 'pdf_ia' ? 'badge-indigo' : ''}">${j.origen === 'pdf_ia' ? 'PDF IA' : 'Manual'}</span></td>
                      <td class="text-right mono">${imp > 0 ? E.formatearPesos(imp) : '—'}</td>
                      <td>${cerrado ? '<span class="badge badge-amber">Cerrado</span>' : '<span class="badge badge-emerald">Abierto</span>'}</td>
                      <td class="text-right" style="white-space:nowrap">
                        <button class="btn btn-sm btn-ghost" ${cerrado ? 'disabled title="Período cerrado (409 PERIODO_CERRADO)"' : ''} onclick="SIGCHApp.openJornadaModal(${j.id})">Editar / Extras</button>
                        <button class="btn btn-sm btn-danger" ${cerrado ? 'disabled title="Período cerrado"' : ''} onclick="SIGCHApp.deleteJornada(${j.id})">Borrar</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
              ${jornadasMes.length > 0 ? `
                <tfoot>
                  <tr>
                    <td colspan="3">TOTALES DEL PERÍODO (${jornadasMes.filter((x) => x.tipo === 'trabajada').length} trabajadas)</td>
                    <td class="text-right mono">${E.formatearMinutos(sumTot)}</td>
                    <td class="text-right mono">${E.formatearMinutos(sumNoct)}</td>
                    <td class="text-right mono">${E.formatearMinutos(sumFer)}</td>
                    <td class="mono" style="color:#8ad1af">${E.formatearMinutos(sumAdic)}</td>
                    <td></td>
                    <td class="text-right mono" style="color:var(--amber-glow)">${E.formatearPesos(sumImp)}</td>
                    <td colspan="2"></td>
                  </tr>
                </tfoot>
              ` : ''}
            </table>
          </div>

          <!-- Vista tarjetas táctiles para celular (<= 768px) -->
          <div class="mobile-card-list">
            ${jornadasMes.length === 0 ? `
              <div class="mobile-shift-card text-center" style="color:var(--ink-muted); padding:28px">
                No hay jornadas en ${E.formatearPeriodo(mes)}.
                <div style="margin-top:12px">
                  <button class="btn btn-sm btn-amber" onclick="SIGCHApp.openJornadaModal(null, '${mes}-01')">+ Cargar jornada</button>
                </div>
              </div>
            ` : jornadasMes.map((j) => {
              const cerrado = esFechaEnPeriodoCerrado(j.fecha, uid);
              const imp = E.calcularImporteEstimadoDia(j, escala, perfil, mes);
              return `
                <div class="mobile-shift-card ${j.esFeriado ? 'is-feriado' : ''}">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:8px">
                    <div>
                      <div class="mono" style="font-weight:600; font-size:14px">${E.formatearFecha(j.fecha)} · <span style="text-transform:capitalize; font-family:var(--font-sans); font-weight:400; color:var(--ink-secondary)">${j.diaSemana}</span></div>
                      ${j.esFeriado ? `<div style="font-size:11px; color:var(--amber-glow)">★ ${escapeHtml(j.nombreFeriado || 'Feriado')}</div>` : ''}
                    </div>
                    ${badgeTipoJornada(j.tipo)}
                  </div>

                  ${j.tipo === 'trabajada' ? `
                    <div class="mono" style="font-size:16px; font-weight:600; margin-bottom:6px">
                      ${j.inicio} – ${j.fin}${j.cruzaMedianoche ? ' <span class="badge badge-indigo">+1d</span>' : ''}
                      <span style="font-size:12px; color:var(--ink-secondary); font-weight:400">(${E.formatearMinutos(j.minutosTotales)})</span>
                    </div>
                    ${j.programadoInicio && j.programadoFin && (j.programadoInicio !== j.inicio || j.programadoFin !== j.fin) ? `
                      <div style="font-size:11.5px; color:var(--ink-muted); margin-bottom:6px">Planilla PDF: <span class="mono">${j.programadoInicio}–${j.programadoFin}</span></div>
                    ` : ''}
                    <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px; font-size:11px">
                      ${j.minutosNocturnos ? `<span class="badge badge-indigo">Noct: ${E.formatearMinutos(j.minutosNocturnos)}</span>` : ''}
                      ${j.minutosFeriado ? `<span class="badge badge-amber">Fer: ${E.formatearMinutos(j.minutosFeriado)}</span>` : ''}
                      ${j.extrasAntesMin > 0 ? `<span class="badge badge-emerald">+${j.extrasAntesMin}m antes</span>` : ''}
                      ${j.extrasDespuesMin > 0 ? `<span class="badge badge-emerald">+${j.extrasDespuesMin}m desp.</span>` : ''}
                      ${j.gerenteAutoriza ? `<span class="badge badge-amber">Gerente: ${escapeHtml(j.gerenteAutoriza)}</span>` : ''}
                    </div>
                  ` : ''}

                  <div style="display:flex; justify-content:space-between; align-items:center; padding-top:10px; border-top:1px solid var(--border-hairline)">
                    <span class="mono" style="color:var(--amber-glow); font-weight:600; font-size:15px">${imp > 0 ? E.formatearPesos(imp) : '—'}</span>
                    ${!cerrado ? `
                      <div style="display:flex; gap:8px">
                        <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.openJornadaModal(${j.id})">Editar / Extras</button>
                        <button class="btn btn-sm btn-danger" onclick="SIGCHApp.deleteJornada(${j.id})">Borrar</button>
                      </div>
                    ` : '<span class="badge badge-amber">Cerrado</span>'}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : renderImportadorHorarios()}
    `;
  }

  function openJornadaModal(jornadaId = null, defaultDate = null) {
    const uid = state.currentUserId;
    const existing = jornadaId ? state.jornadas.find((j) => j.id === jornadaId) : null;
    if (existing && esFechaEnPeriodoCerrado(existing.fecha, uid)) {
      toast('409 PERIODO_CERRADO — No se puede editar una jornada de un período con liquidación cerrada.', 'err');
      return;
    }

    const fecha = existing ? existing.fecha : (defaultDate || `${state.selectedMonth}-15`);
    const tipo = existing ? existing.tipo : 'trabajada';
    const planIni = existing?.programadoInicio || existing?.inicio || '16:00';
    const planFin = existing?.programadoFin || existing?.fin || '23:00';
    const extrasAntes = existing?.extrasAntesMin || 0;
    const extrasDespues = existing?.extrasDespuesMin || 0;
    const gerente = existing?.gerenteAutoriza || '';
    const obs = existing?.observacion || '';
    const gerentesSugeridos = obtenerGerentesConocidos();

    openModal(`
      <div class="modal-header">
        <div>
          <span class="micro-label">${existing ? 'Editar Turno & Horas Extras' : 'Alta de Jornada'} · Clasificación en Vivo</span>
          <h3>${existing ? `Jornada del ${E.formatearFecha(existing.fecha)}` : 'Nueva Jornada Laboral'}</h3>
        </div>
        <button class="icon-btn" onclick="SIGCHApp.closeModal()">&times;</button>
      </div>
      <form id="jornada-form" onsubmit="SIGCHApp.saveJornada(event, ${existing ? existing.id : 'null'})">
        <div class="modal-body">
          <div class="form-grid">
            <div class="form-field">
              <label for="jf-fecha">Fecha *</label>
              <input id="jf-fecha" type="date" class="form-control" value="${fecha}" required oninput="SIGCHApp.updateJornadaPreview()" />
            </div>
            <div class="form-field">
              <label for="jf-tipo">Tipo de jornada *</label>
              <select id="jf-tipo" class="form-control" onchange="SIGCHApp.updateJornadaPreview()">
                <option value="trabajada" ${tipo === 'trabajada' ? 'selected' : ''}>Trabajada</option>
                <option value="franco" ${tipo === 'franco' ? 'selected' : ''}>Franco</option>
                <option value="ausencia_justificada" ${tipo === 'ausencia_justificada' ? 'selected' : ''}>Ausencia justificada</option>
                <option value="ausencia_injustificada" ${tipo === 'ausencia_injustificada' ? 'selected' : ''}>Ausencia injustificada</option>
                <option value="licencia_anual" ${tipo === 'licencia_anual' ? 'selected' : ''}>Licencia anual (conserva presentismo)</option>
              </select>
            </div>
            <div class="form-field jf-time-field">
              <label for="jf-pini">Entrada planilla / PDF (24 hs, ej. 16:30) *</label>
              <input id="jf-pini" type="text" inputmode="numeric" maxlength="5" pattern="^([01]\d|2[0-3]):[0-5]\d$" placeholder="16:30" class="form-control time-24-input" value="${planIni}" oninput="SIGCHApp.updateJornadaPreview()" />
            </div>
            <div class="form-field jf-time-field">
              <label for="jf-pfin">Salida planilla / PDF (24 hs, ej. 21:00) *</label>
              <input id="jf-pfin" type="text" inputmode="numeric" maxlength="5" pattern="^([01]\d|2[0-3]):[0-5]\d$" placeholder="21:00" class="form-control time-24-input" value="${planFin}" oninput="SIGCHApp.updateJornadaPreview()" />
            </div>
          </div>

          <div class="extras-box jf-time-field" style="flex-direction:column">
            <div class="extras-box-title">
              <span>Horas Extras · Entré antes / Me quedé después</span>
              <span id="jf-franja-real-badge" class="badge badge-amber"></span>
            </div>
            <div class="form-grid">
              <div class="form-field">
                <label for="jf-ext-antes">Entré antes (minutos)</label>
                <input id="jf-ext-antes" type="number" min="0" max="480" step="5" class="form-control mono" value="${extrasAntes}" placeholder="Ej. 30" oninput="SIGCHApp.updateJornadaPreview()" />
                <span class="field-hint">Adelanta tu hora real de entrada y suma como hora extra.</span>
              </div>
              <div class="form-field">
                <label for="jf-ext-despues">Me quedé después (minutos)</label>
                <input id="jf-ext-despues" type="number" min="0" max="480" step="5" class="form-control mono" value="${extrasDespues}" placeholder="Ej. 45" oninput="SIGCHApp.updateJornadaPreview()" />
                <span class="field-hint">Extiende tu hora real de salida (también suma nocturnidad si pasa las 21:00).</span>
              </div>
              <div class="form-field full">
                <label for="jf-gerente">Nombre del Gerente que me pidió las horas extras</label>
                <input id="jf-gerente" type="text" list="gerentes-datalist" class="form-control" value="${escapeHtml(gerente)}" placeholder="Ej. Marcos Díaz, Sofía López..." />
                <datalist id="gerentes-datalist">
                  ${gerentesSugeridos.map((g) => `<option value="${escapeHtml(g)}"></option>`).join('')}
                </datalist>
              </div>
            </div>
          </div>

          <div class="form-field" style="margin-top:14px">
            <label for="jf-obs">Observación</label>
            <input id="jf-obs" type="text" class="form-control" placeholder="Ej. Cobertura en cocina, cierre de salón..." value="${escapeHtml(obs)}" />
          </div>

          <div id="jf-preview" class="preview-strip"></div>
          <div id="jf-err" class="field-error hidden" style="margin-top:10px"></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" onclick="SIGCHApp.closeModal()">Cancelar</button>
          <button type="submit" class="btn btn-amber">${existing ? 'Guardar Cambios' : 'Registrar Jornada'}</button>
        </div>
      </form>
    `);
    updateJornadaPreview();
  }

  function updateJornadaPreview() {
    const tipo = document.getElementById('jf-tipo')?.value;
    const isTrab = tipo === 'trabajada';
    document.querySelectorAll('.jf-time-field').forEach((el) => {
      el.style.display = isTrab ? (el.classList.contains('extras-box') ? 'block' : 'flex') : 'none';
    });
    const prev = document.getElementById('jf-preview');
    const errEl = document.getElementById('jf-err');
    const badgeReal = document.getElementById('jf-franja-real-badge');
    if (!prev) return;
    errEl.classList.add('hidden');

    const fecha = document.getElementById('jf-fecha').value;
    const pIni = document.getElementById('jf-pini').value;
    const pFin = document.getElementById('jf-pfin').value;
    const extAntes = Math.max(0, Number(document.getElementById('jf-ext-antes')?.value || 0));
    const extDesp = Math.max(0, Number(document.getElementById('jf-ext-despues')?.value || 0));
    const franjaReal = isTrab ? E.calcularFranjaRealConExtras(pIni, pFin, extAntes, extDesp) : { inicio: null, fin: null };

    if (badgeReal && isTrab) {
      badgeReal.textContent = `Franja Real: ${franjaReal.inicio} – ${franjaReal.fin}`;
    }

    try {
      const clasif = E.clasificarJornada({
        fecha,
        tipo,
        inicio: franjaReal.inicio,
        fin: franjaReal.fin,
        programadoInicio: isTrab ? pIni : null,
        programadoFin: isTrab ? pFin : null,
        extrasAntesMin: extAntes,
        extrasDespuesMin: extDesp
      }, state.feriados);
      const periodo = fecha.slice(0, 7);
      const escala = E.resolverEscalaVigente(state.escalas, periodo);
      const imp = E.calcularImporteEstimadoDia(clasif, escala, currentPerfil(), periodo);

      prev.innerHTML = `
        <div><span class="micro-label">Totales Reales</span><div class="mono" style="font-size:15px">${E.formatearMinutos(clasif.minutosTotales)}</div></div>
        <div><span class="micro-label">Nocturnas</span><div class="mono" style="font-size:15px; color:#beb2e3">${E.formatearMinutos(clasif.minutosNocturnos)}</div></div>
        <div><span class="micro-label">Extras (+${clasif.esAdicionalAl100 ? '100' : '50'}%)</span><div class="mono" style="font-size:15px; color:#8ad1af">${E.formatearMinutos(clasif.minutosAdicionales)}</div></div>
        <div><span class="micro-label">Estimado Día</span><div class="mono" style="font-size:15px; color:var(--amber-glow)">${E.formatearPesos(imp)}</div></div>
      `;
    } catch (e) {
      prev.innerHTML = `<div style="grid-column:1/-1; color:#e8968f; font-size:12px">${escapeHtml(e.message)}</div>`;
    }
  }

  function saveJornada(ev, editId) {
    ev.preventDefault();
    const uid = state.currentUserId;
    const fecha = document.getElementById('jf-fecha').value;
    const tipo = document.getElementById('jf-tipo').value;
    const programadoInicio = tipo === 'trabajada' ? document.getElementById('jf-pini').value : null;
    const programadoFin = tipo === 'trabajada' ? document.getElementById('jf-pfin').value : null;
    const extrasAntesMin = tipo === 'trabajada' ? Math.max(0, Number(document.getElementById('jf-ext-antes').value || 0)) : 0;
    const extrasDespuesMin = tipo === 'trabajada' ? Math.max(0, Number(document.getElementById('jf-ext-despues').value || 0)) : 0;
    const gerenteAutoriza = tipo === 'trabajada' ? document.getElementById('jf-gerente').value.trim() : '';
    const observacion = document.getElementById('jf-obs').value.trim();
    const errEl = document.getElementById('jf-err');

    const franjaReal = tipo === 'trabajada'
      ? E.calcularFranjaRealConExtras(programadoInicio, programadoFin, extrasAntesMin, extrasDespuesMin)
      : { inicio: null, fin: null };
    const inicio = franjaReal.inicio;
    const fin = franjaReal.fin;

    if (esFechaEnPeriodoCerrado(fecha, uid)) {
      errEl.textContent = '409 PERIODO_CERRADO — La fecha elegida pertenece a una liquidación cerrada.';
      errEl.classList.remove('hidden');
      return;
    }

    let clasif;
    try {
      clasif = E.clasificarJornada({
        fecha,
        tipo,
        inicio,
        fin,
        programadoInicio,
        programadoFin,
        extrasAntesMin,
        extrasDespuesMin,
        gerenteAutoriza
      }, state.feriados);
    } catch (err) {
      errEl.textContent = `422 VALIDACION — ${err.message}`;
      errEl.classList.remove('hidden');
      return;
    }

    // Verificar solapamiento en el mismo día (409 JORNADA_SUPERPUESTA)
    if (tipo === 'trabajada') {
      const a1 = E.parseHoraAMinutos(inicio);
      const a2Raw = E.parseHoraAMinutos(fin);
      const a2 = a2Raw <= a1 ? a2Raw + 1440 : a2Raw;
      const overlap = state.jornadas.some((j) => {
        if (j.usuarioId !== uid || j.fecha !== fecha || j.tipo !== 'trabajada' || j.id === editId) return false;
        const b1 = E.parseHoraAMinutos(j.inicio);
        const b2Raw = E.parseHoraAMinutos(j.fin);
        const b2 = b2Raw <= b1 ? b2Raw + 1440 : b2Raw;
        return Math.max(a1, b1) < Math.min(a2, b2);
      });
      if (overlap) {
        errEl.textContent = '409 JORNADA_SUPERPUESTA — Ya existe una jornada que se solapa en esa franja horaria.';
        errEl.classList.remove('hidden');
        return;
      }
    }

    if (editId) {
      const idx = state.jornadas.findIndex((j) => j.id === editId);
      const antes = { ...state.jornadas[idx] };
      const updated = {
        ...antes,
        ...clasif,
        programadoInicio,
        programadoFin,
        extrasAntesMin,
        extrasDespuesMin,
        gerenteAutoriza,
        adicionalesManual: false,
        observacion
      };
      state.jornadas[idx] = updated;
      registrarAuditoria('jornada', editId, 'EDITAR', `Edición jornada ${E.formatearFecha(fecha)} (${inicio ? `${inicio}–${fin}` : tipo}${gerenteAutoriza ? ` · Gerente: ${gerenteAutoriza}` : ''})`, antes, updated);
      toast('Jornada actualizada. Tu pre-recibo quincenal ya refleja las horas extras.', 'ok');
    } else {
      const nueva = {
        id: state.nextIds.jornada++,
        usuarioId: uid,
        ...clasif,
        programadoInicio,
        programadoFin,
        extrasAntesMin,
        extrasDespuesMin,
        gerenteAutoriza,
        adicionalesManual: false,
        origen: 'manual',
        observacion
      };
      state.jornadas.push(nueva);
      registrarAuditoria('jornada', nueva.id, 'CREAR', `Alta jornada ${E.formatearFecha(fecha)} (${inicio ? `${inicio}–${fin}` : tipo}${gerenteAutoriza ? ` · Gerente: ${gerenteAutoriza}` : ''})`, null, nueva);
      toast('Jornada registrada y sumada al cálculo quincenal.', 'ok');
    }

    state.selectedMonth = fecha.slice(0, 7);
    guardarEstado();
    closeModal();
    render();
  }

  function deleteJornada(id) {
    const j = state.jornadas.find((x) => x.id === id);
    if (!j) return;
    if (esFechaEnPeriodoCerrado(j.fecha, j.usuarioId)) {
      toast('409 PERIODO_CERRADO — No podés borrar una jornada de un período cerrado.', 'err');
      return;
    }
    openConfirmDialog({
      titulo: 'Eliminar Jornada',
      mensaje: `¿Confirmás eliminar la jornada del ${E.formatearFecha(j.fecha)} (${j.inicio ? `${j.inicio}–${j.fin}` : labelTipoJornada(j.tipo)})? Quedará asentado en auditoría.`,
      confirmarTexto: 'Eliminar',
      peligro: true,
      onConfirm: () => {
        state.jornadas = state.jornadas.filter((x) => x.id !== id);
        registrarAuditoria('jornada', id, 'ELIMINAR', `Eliminación de jornada del ${E.formatearFecha(j.fecha)}`, j, null);
        guardarEstado();
        closeSheet();
        toast('Jornada eliminada.', 'ok');
        render();
      }
    });
  }

  // --- Importador PDF de Horarios (LECTURA REAL: PDF.js local + Gemini 2.5 Flash opcional) ---
  function renderImportadorHorarios() {
    const perfil = currentPerfil();
    const mes = state.selectedMonth;
    const nombreBuscado = ui.pdfSearchName !== '' ? ui.pdfSearchName : (perfil?.nombrePlanilla || '');
    const gerentesSugeridos = obtenerGerentesConocidos();
    const tieneGemini = Boolean((ui.geminiApiKey || '').trim());

    if (ui.importHorariosStep === 'loading') {
      return `
        <div class="card" style="text-align:center; padding:54px 24px">
          <span class="micro-label" style="color:var(--amber-glow)">
            ${tieneGemini ? 'Google Gemini 2.5 Flash · Lectura Visual Real del PDF' : 'PDF.js · Extracción Real de Grilla del PDF'}
          </span>
          <h2 class="serif" style="font-size:30px; margin:10px 0 8px">Leyendo tu archivo PDF real...</h2>
          <p style="color:var(--ink-secondary); max-width:520px; margin:0 auto 20px">
            Buscando a <strong>${escapeHtml(nombreBuscado)}</strong> en <strong>${escapeHtml(ui.lastUploadedPdfFile?.name || 'tu PDF')}</strong>, detectando columnas de fechas y transcribiendo tus franjas horarias reales.
          </p>
          <div style="width:260px; height:2px; background:var(--border-hairline); margin:0 auto; overflow:hidden">
            <div style="width:72%; height:100%; background:var(--amber-glow)"></div>
          </div>
        </div>
      `;
    }

    if (ui.importHorariosStep === 'error') {
      return `
        <div class="card">
          <div class="card-header">
            <div>
              <span class="badge badge-danger">ERROR AL LEER EL PDF</span>
              <h2 class="card-title" style="margin-top:8px">No se pudo procesar el archivo</h2>
            </div>
            <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.resetImportHorarios()">Volver</button>
          </div>
          <p style="color:#e8968f; margin-top:0">${escapeHtml(ui.importHorariosError || 'Error desconocido al leer el PDF.')}</p>
          <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:14px">
            ${ui.lastUploadedPdfFile ? `<button class="btn btn-amber" onclick="SIGCHApp.reprocesarPdfActual()">Reintentar lectura</button>` : ''}
            <button class="btn btn-ghost" onclick="SIGCHApp.resetImportHorarios()">Subir otro PDF</button>
          </div>
        </div>
      `;
    }

    if (ui.importHorariosStep === 'scanned') {
      return `
        <div class="card">
          <div class="card-header">
            <div>
              <span class="badge badge-amber">PDF ESCANEADO / SIN TEXTO SELECCIONABLE</span>
              <h2 class="card-title" style="margin-top:8px">Este PDF es una imagen o foto</h2>
            </div>
            <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.resetImportHorarios()">Volver</button>
          </div>
          <p style="color:var(--ink-secondary); margin-top:0">
            El lector local (<code class="mono">PDF.js</code>) confirmó que <strong>${escapeHtml(ui.lastUploadedPdfFile?.name || 'este archivo')}</strong> no tiene texto seleccionable (fue exportado como imagen/foto).
            Para leer PDFs escaneados o tablas con diseño complejo, conectá tu clave gratuita de <strong>Google Gemini API</strong> (se guarda solo en tu navegador esta sesión):
          </p>
          <div class="form-grid" style="margin:16px 0">
            <div class="form-field full">
              <label for="scanned-gemini-key">Google Gemini API Key (Google AI Studio — aistudio.google.com)</label>
              <input id="scanned-gemini-key" type="password" class="form-control mono" placeholder="AIzaSy..." value="${escapeHtml(ui.geminiApiKey)}" oninput="SIGCHApp.setGeminiApiKey(this.value)" />
            </div>
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap">
            <button class="btn btn-amber" onclick="SIGCHApp.reprocesarPdfActual()">Leer este PDF con Gemini Vision IA</button>
            <button class="btn btn-ghost" onclick="SIGCHApp.abrirCargaManualVacia()">Cargar turnos manualmente</button>
          </div>
        </div>
      `;
    }

    if (ui.importHorariosStep === 'notfound') {
      const res = ui.lastPdfResult || { empleadosDetectados: [], textoCrudo: '', advertencias: [] };
      const candidatos = res.empleadosDetectados || [];
      return `
        <div class="card">
          <div class="card-header">
            <div>
              <span class="badge badge-danger">422 EMPLEADO_NO_ENCONTRADO_EN_PDF</span>
              <h2 class="card-title" style="margin-top:8px">No encontramos "${escapeHtml(nombreBuscado)}" en ${escapeHtml(ui.lastUploadedPdfFile?.name || 'el PDF')}</h2>
            </div>
            <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.resetImportHorarios()">Subir otro PDF</button>
          </div>

          <p style="color:var(--ink-secondary); margin-top:0">
            ${candidatos.length > 0
              ? 'Estos son los nombres/filas REALES que encontramos dentro de tu PDF. Hacé clic en el que corresponde a tu persona para extraer tus horarios de inmediato:'
              : 'No se pudieron detectar nombres en formato estándar en este PDF. Escribí una parte exacta de tu apellido tal como figura abajo en el texto del PDF, o conectá Gemini IA:'}
          </p>

          ${candidatos.length > 0 ? `
            <div style="display:flex; flex-wrap:wrap; gap:8px; margin:14px 0 18px">
              ${candidatos.map((n) => `
                <button class="btn btn-sm" onclick="SIGCHApp.reprocesarPdfActual('${escapeHtml(n)}')">${escapeHtml(n)}</button>
              `).join('')}
            </div>
          ` : ''}

          <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:flex-end; margin-bottom:16px">
            <div class="form-field" style="flex:1; min-width:240px">
              <label for="retry-name-input">O probá buscar otro texto exacto dentro del PDF</label>
              <input id="retry-name-input" type="text" class="form-control" value="${escapeHtml(nombreBuscado)}" placeholder="Ej. solo tu apellido..." />
            </div>
            <button class="btn btn-amber" onclick="SIGCHApp.reprocesarPdfActual(document.getElementById('retry-name-input').value)">Buscar de nuevo en el PDF</button>
          </div>

          ${res.textoCrudo ? `
            <details style="margin-top:14px; border-top:1px solid var(--border-hairline); padding-top:12px">
              <summary style="cursor:pointer; color:var(--amber-glow); font-size:12px; letter-spacing:0.12em; text-transform:uppercase">
                Ver texto crudo real leído del PDF (para verificar cómo figura tu nombre)
              </summary>
              <pre class="card mono" style="margin-top:10px; font-size:11px; max-height:260px; overflow:auto; white-space:pre-wrap">${escapeHtml(res.textoCrudo)}</pre>
            </details>
          ` : ''}
        </div>
      `;
    }

    if (ui.importHorariosStep === 'review' && ui.importHorariosDraft) {
      const d = ui.importHorariosDraft;
      const escala = E.resolverEscalaVigente(state.escalas, mes);
      return `
        <div class="card">
          <div class="card-header">
            <div>
              <span class="micro-label" style="color:var(--amber-glow)">
                Paso 2 · ${escapeHtml(d.motor || 'Extracción real')} · Revisá turnos, agregá horas extras y el gerente
              </span>
              <h2 class="card-title">Planilla de ${escapeHtml(d.nombreDetectado)} — ${escapeHtml(d.archivoNombre)}</h2>
              <div class="field-hint">
                Persona detectada: <strong>${escapeHtml(d.nombreDetectado)}</strong> (coincidencia ${Math.round(d.coincidencia * 100)}%) · Turnos extraídos: <strong>${d.turnos.length}</strong> · Al confirmar se suma al Pre-Recibo Quincenal.
              </div>
            </div>
            <div class="toolbar-group">
              <select class="form-control" style="width:auto" onchange="SIGCHApp.setImportHorariosPolicy(this.value)">
                <option value="reemplazar" ${d.politicaConflicto === 'reemplazar' ? 'selected' : ''}>Conflictos: Reemplazar existentes</option>
                <option value="omitir" ${d.politicaConflicto === 'omitir' ? 'selected' : ''}>Conflictos: Omitir existentes</option>
              </select>
              <button class="btn btn-sm" onclick="SIGCHApp.addImportHorarioRow()">+ Agregar Día</button>
            </div>
          </div>

          ${d.advertencias.length > 0 ? `
            <div style="background:var(--amber-soft); border:1px solid var(--border-amber); padding:12px 16px; margin-bottom:16px; font-size:12.5px">
              <strong style="color:var(--amber-glow)">Aviso de extracción:</strong> ${d.advertencias.map(escapeHtml).join(' · ')}
            </div>
          ` : ''}

          <datalist id="import-gerentes-list">
            ${gerentesSugeridos.map((g) => `<option value="${escapeHtml(g)}"></option>`).join('')}
          </datalist>

          <div class="table-wrap desktop-only" style="margin-bottom:18px">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Fecha (DD/MM/AAAA)</th>
                  <th>Planilla Ent. (24h)</th>
                  <th>Planilla Sal. (24h)</th>
                  <th class="text-center">Libre</th>
                  <th>Entré antes (min)</th>
                  <th>Me quedé (min)</th>
                  <th>Gerente que pidió</th>
                  <th class="text-right">Real &amp; Est. Día</th>
                  <th>Celda PDF</th>
                  <th class="text-right">Quitar</th>
                </tr>
              </thead>
              <tbody>
                ${d.turnos.length === 0 ? `
                  <tr><td colspan="10" class="text-center" style="padding:32px; color:var(--ink-muted)">
                    No se extrajeron horarios automáticamente de esta fila. Podés agregarlos con <strong>+ Agregar Día</strong> o conectar tu clave de <strong>Google Gemini IA</strong> arriba para tablas complejas.
                  </td></tr>
                ` : d.turnos.map((t, idx) => {
                  const extA = Math.max(0, Number(t.extrasAntesMin) || 0);
                  const extD = Math.max(0, Number(t.extrasDespuesMin) || 0);
                  const real = !t.esFranco ? E.calcularFranjaRealConExtras(t.entrada, t.salida, extA, extD) : { inicio: null, fin: null };
                  const clasif = t.esFranco
                    ? { minutosTotales: 0, minutosNocturnos: 0, minutosFeriado: 0, minutosAdicionales: 0 }
                    : (() => {
                        try {
                          return E.clasificarJornada({
                            fecha: t.fecha,
                            tipo: 'trabajada',
                            inicio: real.inicio,
                            fin: real.fin,
                            programadoInicio: t.entrada,
                            programadoFin: t.salida,
                            extrasAntesMin: extA,
                            extrasDespuesMin: extD,
                            gerenteAutoriza: t.gerenteAutoriza || ''
                          }, state.feriados);
                        } catch { return null; }
                      })();
                  const impEst = clasif && !t.esFranco ? E.calcularImporteEstimadoDia(clasif, escala, perfil, t.fecha.slice(0, 7)) : 0;
                  const cerrado = esFechaEnPeriodoCerrado(t.fecha, state.currentUserId);
                  const diaLegible = `${E.DIAS_CORTO[E.diaSemanaNumero(t.fecha)]} ${E.formatearFecha(t.fecha)}`;
                  return `
                    <tr style="${t.confianza < 0.8 ? 'background:rgba(224,176,99,0.12)' : ''}">
                      <td>
                        <div style="font-size:11px; color:var(--amber-glow); font-weight:600; margin-bottom:3px">${diaLegible}</div>
                        <input type="date" class="form-control mono" style="padding:4px 6px; width:132px; font-size:12px" value="${t.fecha}" onchange="SIGCHApp.editImportHorarioRow(${idx}, 'fecha', this.value)" />
                        ${cerrado ? '<div><span class="badge badge-danger">Cerrado</span></div>' : ''}
                      </td>
                      <td><input type="text" inputmode="numeric" maxlength="5" placeholder="16:30" class="form-control time-24-input" style="padding:5px 6px; width:76px" value="${escapeHtml(t.entrada || '')}" ${t.esFranco ? 'disabled' : ''} onchange="SIGCHApp.editImportHorarioRow(${idx}, 'entrada', this.value)" /></td>
                      <td><input type="text" inputmode="numeric" maxlength="5" placeholder="21:00" class="form-control time-24-input" style="padding:5px 6px; width:76px" value="${escapeHtml(t.salida || '')}" ${t.esFranco ? 'disabled' : ''} onchange="SIGCHApp.editImportHorarioRow(${idx}, 'salida', this.value)" /></td>
                      <td class="text-center"><input type="checkbox" ${t.esFranco ? 'checked' : ''} onchange="SIGCHApp.editImportHorarioRow(${idx}, 'esFranco', this.checked)" /></td>
                      <td><input type="number" min="0" max="480" step="5" class="form-control mono" style="padding:5px 6px; width:72px" value="${extA}" ${t.esFranco ? 'disabled' : ''} onchange="SIGCHApp.editImportHorarioRow(${idx}, 'extrasAntesMin', this.value)" /></td>
                      <td><input type="number" min="0" max="480" step="5" class="form-control mono" style="padding:5px 6px; width:72px" value="${extD}" ${t.esFranco ? 'disabled' : ''} onchange="SIGCHApp.editImportHorarioRow(${idx}, 'extrasDespuesMin', this.value)" /></td>
                      <td><input type="text" list="import-gerentes-list" class="form-control" style="padding:5px 8px; width:135px" placeholder="Nombre gerente" value="${escapeHtml(t.gerenteAutoriza || '')}" ${t.esFranco ? 'disabled' : ''} onchange="SIGCHApp.editImportHorarioRow(${idx}, 'gerenteAutoriza', this.value)" /></td>
                      <td class="text-right mono" style="font-size:11.5px; white-space:nowrap">
                        ${t.esFranco ? (t.esVacaciones ? '<span class="badge badge-emerald">Vacaciones</span>' : 'Franco / Libre') : (clasif ? `
                          <div><strong>${real.inicio}–${real.fin}</strong> (${E.formatearMinutos(clasif.minutosTotales)})</div>
                          <div style="color:var(--amber-glow)">${E.formatearPesos(impEst)}${clasif.minutosAdicionales ? ` · <span style="color:#8ad1af">+${clasif.minutosAdicionales}m ext</span>` : ''}</div>
                        ` : '<span style="color:var(--danger)">Formato HH:mm</span>')}
                      </td>
                      <td style="font-size:11px; color:var(--ink-muted); max-width:120px; overflow:hidden; text-overflow:ellipsis" title="${escapeHtml(t.textoOriginal || '')}">
                        "${escapeHtml(t.textoOriginal || '—')}"
                      </td>
                      <td class="text-right">
                        <button class="btn btn-sm btn-danger" onclick="SIGCHApp.removeImportHorarioRow(${idx})">&times;</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>

          <!-- Tarjetas táctiles móviles para revisar y editar el PDF en el celular -->
          <div class="mobile-card-list" style="margin-bottom:18px">
            ${d.turnos.length === 0 ? `
              <div class="mobile-shift-card text-center" style="color:var(--ink-muted); padding:24px">
                Sin turnos extraídos. Tocá <strong>+ Agregar Día</strong> para cargarlos.
              </div>
            ` : d.turnos.map((t, idx) => {
              const extA = Math.max(0, Number(t.extrasAntesMin) || 0);
              const extD = Math.max(0, Number(t.extrasDespuesMin) || 0);
              const real = !t.esFranco ? E.calcularFranjaRealConExtras(t.entrada, t.salida, extA, extD) : { inicio: null, fin: null };
              const clasif = t.esFranco
                ? null
                : (() => {
                    try {
                      return E.clasificarJornada({
                        fecha: t.fecha, tipo: 'trabajada', inicio: real.inicio, fin: real.fin,
                        programadoInicio: t.entrada, programadoFin: t.salida,
                        extrasAntesMin: extA, extrasDespuesMin: extD, gerenteAutoriza: t.gerenteAutoriza || ''
                      }, state.feriados);
                    } catch { return null; }
                  })();
              const impEst = clasif ? E.calcularImporteEstimadoDia(clasif, escala, perfil, t.fecha.slice(0, 7)) : 0;
              const diaLegible = `${E.DIAS_CORTO[E.diaSemanaNumero(t.fecha)]} ${E.formatearFecha(t.fecha)}`;
              return `
                <div class="mobile-shift-card ${t.confianza < 0.8 ? 'is-low-conf' : ''}">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px">
                    <div>
                      <div style="font-weight:700; color:var(--amber-glow); font-size:14px">${diaLegible}</div>
                      <div style="font-size:11px; color:var(--ink-muted)">PDF: "${escapeHtml(t.textoOriginal || '—')}"</div>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px">
                      <label style="display:inline-flex; align-items:center; gap:5px; font-size:11.5px; color:var(--ink-secondary)">
                        <input type="checkbox" ${t.esFranco ? 'checked' : ''} onchange="SIGCHApp.editImportHorarioRow(${idx}, 'esFranco', this.checked)" />
                        Libre
                      </label>
                      <button class="btn btn-sm btn-danger" onclick="SIGCHApp.removeImportHorarioRow(${idx})">&times;</button>
                    </div>
                  </div>

                  ${!t.esFranco ? `
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px">
                      <div class="form-field">
                        <label>Entrada (24h)</label>
                        <input type="text" inputmode="numeric" maxlength="5" class="form-control time-24-input" value="${escapeHtml(t.entrada || '')}" onchange="SIGCHApp.editImportHorarioRow(${idx}, 'entrada', this.value)" />
                      </div>
                      <div class="form-field">
                        <label>Salida (24h)</label>
                        <input type="text" inputmode="numeric" maxlength="5" class="form-control time-24-input" value="${escapeHtml(t.salida || '')}" onchange="SIGCHApp.editImportHorarioRow(${idx}, 'salida', this.value)" />
                      </div>
                      <div class="form-field">
                        <label>Entré antes (min)</label>
                        <input type="number" min="0" max="480" step="5" class="form-control mono" value="${extA}" onchange="SIGCHApp.editImportHorarioRow(${idx}, 'extrasAntesMin', this.value)" />
                      </div>
                      <div class="form-field">
                        <label>Me quedé (min)</label>
                        <input type="number" min="0" max="480" step="5" class="form-control mono" value="${extD}" onchange="SIGCHApp.editImportHorarioRow(${idx}, 'extrasDespuesMin', this.value)" />
                      </div>
                    </div>
                    <div class="form-field" style="margin-bottom:10px">
                      <label>Gerente que pidió extras</label>
                      <input type="text" list="import-gerentes-list" class="form-control" placeholder="Nombre del gerente" value="${escapeHtml(t.gerenteAutoriza || '')}" onchange="SIGCHApp.editImportHorarioRow(${idx}, 'gerenteAutoriza', this.value)" />
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; padding-top:8px; border-top:1px solid var(--border-hairline); font-size:12.5px">
                      <span class="mono">${clasif ? `Real: <strong>${real.inicio}–${real.fin}</strong> (${E.formatearMinutos(clasif.minutosTotales)})` : '<span style="color:var(--danger)">Usá formato HH:mm</span>'}</span>
                      <strong class="mono" style="color:var(--amber-glow)">${E.formatearPesos(impEst)}</strong>
                    </div>
                  ` : `<div style="font-size:12px; color:var(--ink-muted)">${t.esVacaciones ? 'Vacaciones (Licencia anual)' : 'Día Franco / Libre'}</div>`}
                </div>
              `;
            }).join('')}
          </div>

          ${d.textoCrudo ? `
            <details style="margin-bottom:18px; border-top:1px solid var(--border-hairline); padding-top:12px">
              <summary style="cursor:pointer; color:var(--ink-secondary); font-size:11.5px; letter-spacing:0.12em; text-transform:uppercase">
                Ver texto crudo leído del PDF (auditoría de extracción)
              </summary>
              <pre class="card mono" style="margin-top:10px; font-size:11px; max-height:240px; overflow:auto; white-space:pre-wrap">${escapeHtml(d.textoCrudo)}</pre>
            </details>
          ` : ''}

          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:12px">
            <button class="btn btn-ghost" onclick="SIGCHApp.descartarImportHorarios()">Descartar Borrador</button>
            <div class="toolbar-group">
              <button class="btn btn-amber" onclick="SIGCHApp.confirmarImportHorarios(false)">Guardar Jornadas (${d.turnos.length})</button>
              <button class="btn btn-primary" onclick="SIGCHApp.confirmarImportHorarios(true)">Guardar e Ir al Pre-Recibo Quincenal &rarr;</button>
            </div>
          </div>
        </div>
      `;
    }

    // Paso upload con lectura REAL de PDF + Gemini API Key opcional
    return `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <span class="micro-label">Paso 1 · Lector Real de Planilla PDF</span>
              <h2 class="card-title">Ingresá tu nombre y subí el PDF real</h2>
            </div>
          </div>

          <div class="form-grid" style="margin-bottom:18px">
            <div class="form-field full">
              <label for="pdf-search-name">Nombre de la persona a buscar en el PDF *</label>
              <input id="pdf-search-name" type="text" class="form-control" style="font-size:15px; border-color:var(--border-amber)"
                placeholder="Ej. MANCA, ANGEL MARIANO o tu apellido tal como figura en la planilla"
                value="${escapeHtml(nombreBuscado)}"
                oninput="SIGCHApp.setPdfSearchName(this.value)" />
              <span class="field-hint">Escribí tu nombre o apellido exactamente como aparece en el PDF de horarios.</span>
            </div>

            <div class="form-field">
              <label for="pdf-search-quincena">Quincena de referencia</label>
              <select id="pdf-search-quincena" class="form-control" onchange="SIGCHApp.setPdfSearchQuincena(this.value)">
                <option value="q1" ${ui.pdfSearchQuincena === 'q1' ? 'selected' : ''}>1.ª Quincena (días 1 al 15)</option>
                <option value="q2" ${ui.pdfSearchQuincena === 'q2' ? 'selected' : ''}>2.ª Quincena (días 16 a fin de mes)</option>
              </select>
            </div>

            <div class="form-field" style="justify-content:flex-end">
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; padding:10px 0">
                <input type="checkbox" ${ui.pdfSaveNameToProfile ? 'checked' : ''} onchange="SIGCHApp.setPdfSaveName(this.checked)" />
                Guardar este nombre en mi perfil
              </label>
            </div>
          </div>

          <label class="dropzone" for="pdf-horarios-input" style="display:block"
            ondragover="event.preventDefault(); this.classList.add('dragover')"
            ondragleave="this.classList.remove('dragover')"
            ondrop="event.preventDefault(); this.classList.remove('dragover'); SIGCHApp.handlePdfHorariosDrop(event)">
            <div style="font-size:28px; margin-bottom:10px; color:var(--amber-glow)">&#8679;</div>
            <div style="font-family:var(--font-serif); font-size:22px; margin-bottom:6px">Arrastrá tu PDF real aquí o hacé clic para subirlo</div>
            <div class="field-hint">
              Motor activo: <strong style="color:${tieneGemini ? '#8ad1af' : 'var(--amber-glow)'}">${tieneGemini ? 'Google Gemini 2.5 Flash (IA Real)' : 'PDF.js (Lector local real de texto y columnas)'}</strong> ·
              Buscará a <strong id="pdf-dropzone-target-name">${escapeHtml(nombreBuscado || 'tu nombre')}</strong> (&le; 4 MB).
            </div>
            <input id="pdf-horarios-input" type="file" accept="application/pdf" class="hidden" onchange="SIGCHApp.handlePdfHorariosUpload(event)" />
          </label>

          <div style="margin-top:14px; display:flex; flex-wrap:wrap; gap:10px; align-items:center">
            <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.runSimulatedHorariosImport(false)">Probar con datos demo (sin PDF)</button>
            <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.abrirCargaManualVacia()">Abrir tabla vacía manual</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <span class="micro-label">Motor IA · Google Gemini 2.5 Flash (Opcional)</span>
              <h2 class="card-title">Conexión Gemini IA Real</h2>
            </div>
            <span class="badge ${tieneGemini ? 'badge-emerald' : 'badge-amber'}">${tieneGemini ? 'Gemini Conectado' : 'Modo PDF.js Local'}</span>
          </div>

          <p style="color:var(--ink-secondary); margin-top:0; font-size:13px">
            Al subir tu PDF, el sistema <strong>lee tu archivo real</strong> usando <code class="mono">PDF.js</code> directamente en tu navegador (reconstruye filas y columnas X/Y).
            Si tu planilla de McDonald's es una <strong>imagen escaneada</strong> o tiene un diseño complejo, pegá aquí tu clave gratuita de <strong>Google Gemini API</strong> (obtenela en <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" style="color:var(--amber-glow); text-decoration:underline">aistudio.google.com/apikey</a>) para que la IA visual la transcriba con máxima precisión:
          </p>

          <div class="form-field" style="margin-bottom:14px">
            <label for="gemini-api-key-input">Gemini API Key (opcional · solo se guarda en esta sesión)</label>
            <div style="display:flex; gap:8px">
              <input id="gemini-api-key-input" type="password" class="form-control mono" placeholder="Pegá tu clave AIzaSy... aquí"
                value="${escapeHtml(ui.geminiApiKey)}" oninput="SIGCHApp.setGeminiApiKey(this.value)" />
              ${tieneGemini ? `<button type="button" class="btn btn-sm btn-danger" onclick="SIGCHApp.setGeminiApiKey(''); SIGCHApp.renderNow()">Quitar</button>` : ''}
            </div>
            <span class="field-hint">Nunca se guarda en el código. Con la clave activa se usa <code class="mono">gemini-2.5-flash</code> sobre el PDF real en base64.</span>
          </div>

          <div style="border-top:1px solid var(--border-hairline); padding-top:14px; font-size:12.5px; color:var(--ink-secondary)">
            <strong style="color:var(--ink-primary)">Cómo funciona al subir tu PDF:</strong>
            <ul style="margin:8px 0 0; padding-left:18px; display:flex; flex-direction:column; gap:6px">
              <li>Extrae tus días y franjas reales del archivo subido (nunca inventa horarios).</li>
              <li>Si tu nombre figura distinto en el PDF, te muestra la lista real de nombres encontrados para elegir tu fila en 1 clic.</li>
              <li>Antes de guardar podés sumar <em>Entré antes</em>, <em>Me quedé después</em> y el <em>Gerente que lo pidió</em>.</li>
            </ul>
          </div>
        </div>
      </div>
    `;
  }

  async function procesarPdfReal(file, nombreForzado = null) {
    const perfil = currentPerfil();
    const nombreObjetivo = (nombreForzado !== null ? nombreForzado : (ui.pdfSearchName || perfil?.nombrePlanilla || '')).trim();
    if (!nombreObjetivo) {
      toast('Escribí el nombre de la persona a buscar en el PDF antes de subir el archivo.', 'err');
      return;
    }

    if (ui.pdfSaveNameToProfile && perfil) {
      perfil.nombrePlanilla = nombreObjetivo;
      guardarEstado();
    }
    ui.pdfSearchName = nombreObjetivo;
    ui.lastUploadedPdfFile = file;
    ui.importHorariosStep = 'loading';
    ui.importHorariosError = '';
    render();

    try {
      const apiKey = (ui.geminiApiKey || '').trim();
      const alias = perfil?.aliasPlanilla || [];
      let resultado;

      if (apiKey) {
        resultado = await window.SIGCHPdfReader.extraerConGeminiApi(
          file,
          apiKey,
          nombreObjetivo,
          alias,
          state.selectedMonth
        );
      } else {
        resultado = await window.SIGCHPdfReader.extraerConPdfJs(
          file,
          nombreObjetivo,
          alias,
          state.selectedMonth
        );
      }

      ui.lastPdfResult = resultado;

      if (resultado.esEscaneado) {
        ui.importHorariosStep = 'scanned';
        render();
        return;
      }

      if (!resultado.empleadoEncontrado) {
        ui.importHorariosStep = 'notfound';
        render();
        return;
      }

      // Deducir quincena predominante de los turnos reales extraídos
      let quincenaDetectada = ui.pdfSearchQuincena || 'q2';
      if (resultado.turnos.length > 0) {
        const primerDia = Number((resultado.turnos[0].fecha || '2026-11-01').slice(8, 10));
        quincenaDetectada = primerDia <= 15 ? 'q1' : 'q2';
        state.selectedMonth = resultado.turnos[0].fecha.slice(0, 7);
        guardarEstado();
      }

      ui.importHorariosDraft = {
        archivoNombre: file.name,
        nombreDetectado: resultado.nombreDetectado || nombreObjetivo,
        quincena: quincenaDetectada,
        coincidencia: resultado.coincidencia || 0.95,
        politicaConflicto: 'reemplazar',
        motor: resultado.motor || (apiKey ? 'Google Gemini 2.5 Flash (IA Real)' : 'PDF.js (Lector local real)'),
        textoCrudo: resultado.textoCrudo || '',
        advertencias: resultado.advertencias || [],
        turnos: resultado.turnos
      };
      ui.importHorariosStep = 'review';
      toast(`PDF procesado con ${ui.importHorariosDraft.motor}: ${resultado.turnos.length} filas extraídas para ${ui.importHorariosDraft.nombreDetectado}.`, 'ok');
      render();
    } catch (err) {
      ui.importHorariosError = err?.message || 'Error al leer el PDF.';
      ui.importHorariosStep = 'error';
      toast(ui.importHorariosError, 'err');
      render();
    }
  }

  function runSimulatedHorariosImport(simularNoEncontrado = false, nombreForzado = null, archivoNombre = null) {
    const perfil = currentPerfil();
    const nombreObjetivo = (nombreForzado || ui.pdfSearchName || perfil?.nombrePlanilla || 'DEMO, TRABAJADOR').trim();

    if (ui.pdfSaveNameToProfile && perfil) {
      perfil.nombrePlanilla = nombreObjetivo;
      guardarEstado();
    }

    ui.importHorariosStep = 'loading';
    render();
    setTimeout(() => {
      if (simularNoEncontrado) {
        ui.lastPdfResult = { empleadosDetectados: ['DEMO, TRABAJADOR', 'FERNANDEZ, LUCIA'], textoCrudo: '' };
        ui.importHorariosStep = 'notfound';
        render();
        return;
      }
      const mes = state.selectedMonth;
      const q = ui.pdfSearchQuincena || 'q2';
      const turnosDemo = q === 'q1'
        ? [
            { fecha: `${mes}-03`, entrada: '16:00', salida: '23:00', esFranco: false, extrasAntesMin: 0, extrasDespuesMin: 0, gerenteAutoriza: '', textoOriginal: 'Demo 16 a 23', confianza: 0.98 },
            { fecha: `${mes}-05`, entrada: '14:00', salida: '21:30', esFranco: false, extrasAntesMin: 30, extrasDespuesMin: 0, gerenteAutoriza: 'Marcos Díaz', textoOriginal: 'Demo 14 a 21:30', confianza: 0.95 },
            { fecha: `${mes}-07`, entrada: '16:00', salida: '23:30', esFranco: false, extrasAntesMin: 0, extrasDespuesMin: 30, gerenteAutoriza: 'Sofía López', textoOriginal: 'Demo 16 a 23:30', confianza: 0.94 },
            { fecha: `${mes}-09`, entrada: '', salida: '', esFranco: true, extrasAntesMin: 0, extrasDespuesMin: 0, gerenteAutoriza: '', textoOriginal: 'Demo FRANCO', confianza: 0.99 }
          ]
        : [
            { fecha: `${mes}-18`, entrada: '16:00', salida: '23:00', esFranco: false, extrasAntesMin: 0, extrasDespuesMin: 0, gerenteAutoriza: '', textoOriginal: 'Demo 16 a 23', confianza: 0.97 },
            { fecha: `${mes}-20`, entrada: '16:00', salida: '23:30', esFranco: false, extrasAntesMin: 0, extrasDespuesMin: 30, gerenteAutoriza: 'Marcos Díaz', textoOriginal: 'Demo 16 a 23.30', confianza: 0.96 },
            { fecha: `${mes}-22`, entrada: '18:00', salida: '01:00', esFranco: false, extrasAntesMin: 15, extrasDespuesMin: 0, gerenteAutoriza: 'Sofía López', textoOriginal: 'Demo 18-01 cierre', confianza: 0.93 },
            { fecha: `${mes}-25`, entrada: '', salida: '', esFranco: true, extrasAntesMin: 0, extrasDespuesMin: 0, gerenteAutoriza: '', textoOriginal: 'Demo FRANCO', confianza: 0.99 }
          ];

      ui.importHorariosDraft = {
        archivoNombre: archivoNombre || `datos_demo_${mes}_${q}.pdf`,
        nombreDetectado: nombreObjetivo,
        quincena: q,
        coincidencia: 1,
        politicaConflicto: 'reemplazar',
        motor: 'Datos de Muestra (Demo sin PDF)',
        textoCrudo: '',
        advertencias: ['Estos son datos de muestra de ejemplo. Para leer tu planilla real, subí tu archivo PDF en el paso anterior.'],
        turnos: turnosDemo
      };
      ui.importHorariosStep = 'review';
      render();
    }, 350);
  }

  function handlePdfHorariosUpload(ev) {
    const file = ev.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast('413 ARCHIVO_DEMASIADO_GRANDE — El PDF no puede superar 4 MB.', 'err');
      return;
    }
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      toast('422 ARCHIVO_INVALIDO — Solo se aceptan archivos en formato PDF.', 'err');
      return;
    }
    procesarPdfReal(file);
  }

  function handlePdfHorariosDrop(ev) {
    const file = ev.dataTransfer?.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast('413 ARCHIVO_DEMASIADO_GRANDE — El PDF no puede superar 4 MB.', 'err');
      return;
    }
    procesarPdfReal(file);
  }

  function abrirCargaManualVacia() {
    const perfil = currentPerfil();
    const mes = state.selectedMonth;
    const q = ui.pdfSearchQuincena || 'q2';
    ui.importHorariosDraft = {
      archivoNombre: 'Carga manual en tabla',
      nombreDetectado: ui.pdfSearchName || perfil?.nombrePlanilla || 'Empleado',
      quincena: q,
      coincidencia: 1,
      politicaConflicto: 'reemplazar',
      motor: 'Carga Manual',
      textoCrudo: '',
      advertencias: [],
      turnos: [
        { fecha: `${mes}-${q === 'q1' ? '01' : '16'}`, entrada: '16:00', salida: '23:00', esFranco: false, extrasAntesMin: 0, extrasDespuesMin: 0, gerenteAutoriza: '', textoOriginal: 'Manual', confianza: 1 }
      ]
    };
    ui.importHorariosStep = 'review';
    render();
  }

  function confirmarImportHorarios(irAReciboQuincenal = false) {
    const d = ui.importHorariosDraft;
    if (!d) return;
    const uid = state.currentUserId;

    // Validar que ninguna fecha a escribir esté en período cerrado
    for (const t of d.turnos) {
      if (esFechaEnPeriodoCerrado(t.fecha, uid)) {
        toast(`409 PERIODO_CERRADO — La fecha ${E.formatearFecha(t.fecha)} pertenece a una liquidación cerrada. Quitala para confirmar.`, 'err');
        return;
      }
    }

    let creadas = 0, omitidas = 0, reemplazadas = 0;
    for (const t of d.turnos) {
      const existentes = state.jornadas.filter((j) => j.usuarioId === uid && j.fecha === t.fecha);
      if (existentes.length > 0) {
        if (d.politicaConflicto === 'omitir') {
          omitidas++;
          continue;
        } else {
          state.jornadas = state.jornadas.filter((j) => !(j.usuarioId === uid && j.fecha === t.fecha));
          reemplazadas++;
        }
      }
      const extAntes = t.esFranco ? 0 : Math.max(0, Number(t.extrasAntesMin) || 0);
      const extDesp = t.esFranco ? 0 : Math.max(0, Number(t.extrasDespuesMin) || 0);
      const gerente = t.esFranco ? '' : (t.gerenteAutoriza || '').trim();
      const real = t.esFranco
        ? { inicio: null, fin: null }
        : E.calcularFranjaRealConExtras(t.entrada, t.salida, extAntes, extDesp);

      const clasif = E.clasificarJornada({
        fecha: t.fecha,
        tipo: t.esFranco ? (t.esVacaciones ? 'licencia_anual' : 'franco') : 'trabajada',
        inicio: real.inicio,
        fin: real.fin,
        programadoInicio: t.esFranco ? null : t.entrada,
        programadoFin: t.esFranco ? null : t.salida,
        extrasAntesMin: extAntes,
        extrasDespuesMin: extDesp,
        gerenteAutoriza: gerente
      }, state.feriados);

      state.jornadas.push({
        id: state.nextIds.jornada++,
        usuarioId: uid,
        ...clasif,
        programadoInicio: t.esFranco ? null : t.entrada,
        programadoFin: t.esFranco ? null : t.salida,
        extrasAntesMin: extAntes,
        extrasDespuesMin: extDesp,
        gerenteAutoriza: gerente,
        adicionalesManual: false,
        origen: 'pdf_ia',
        observacion: `Importado de ${d.archivoNombre} (${d.nombreDetectado})`
      });
      creadas++;
    }

    const quincenaImportada = d.quincena || 'q2';
    const mesImportado = (d.turnos[0]?.fecha || `${state.selectedMonth}-01`).slice(0, 7);

    registrarAuditoria('importacion', state.nextIds.importacion++, 'CONFIRMAR', `Importación PDF "${d.archivoNombre}" para ${d.nombreDetectado}: ${creadas} jornadas guardadas`, null, { creadas, reemplazadas, omitidas, quincena: quincenaImportada });
    ui.importHorariosDraft = null;
    ui.importHorariosStep = 'upload';
    ui.jornadasTab = 'lista';
    guardarEstado();
    toast(`¡Listo! ${creadas} jornadas guardadas (con extras y gerentes) y aplicadas al cálculo de ${E.formatearPeriodo(mesImportado, quincenaImportada)}.`, 'ok');

    if (irAReciboQuincenal) {
      ui.simPeriodo = mesImportado;
      ui.simTipo = quincenaImportada;
      ui.simManualOverride = false;
      ui.route = 'liquidaciones';
      ui.liqTab = 'simulador';
    }
    render();
  }

  // ==========================================================================
  // 4. LIQUIDACIONES, SIMULADOR Y VISTA ESPEJO PRE-RECIBO (RF-L1..L9)
  // ==========================================================================
  function renderLiquidaciones() {
    const uid = state.currentUserId;
    const myLiqs = state.liquidaciones
      .filter((l) => l.usuarioId === uid)
      .filter((l) => ui.liqFilterAnio === 'todos' || l.periodo.startsWith(ui.liqFilterAnio))
      .filter((l) => ui.liqFilterTipo === 'todos' || l.tipo === ui.liqFilterTipo)
      .filter((l) => ui.liqFilterEstado === 'todos' || l.estado === ui.liqFilterEstado)
      .sort((a, b) => b.periodo.localeCompare(a.periodo) || b.id - a.id);

    return `
      <section class="page-banner no-print">
        <div>
          <span class="micro-label" style="color:var(--amber-glow)">Motor Salarial Quincenal CCT 329/2000 · Pre-Recibo Espejo & PDF</span>
          <h1>Liquidaciones Quincenales</h1>
          <p>Calculá automáticamente tu 1.ª y 2.ª quincena con las jornadas del PDF, horas extras (entrar antes / quedarse después), gerentes autorizantes y tu categoría McDonald's.</p>
        </div>
        <div class="page-banner-actions">
          <button class="btn btn-amber" onclick="SIGCHApp.openNuevaLiqModal()">+ Emitir Quincena</button>
          <button class="btn" onclick="SIGCHApp.setLiqTab('simulador')">Abrir Simulador Quincenal</button>
        </div>
      </section>

      ${renderCategoriaMcBar(state.selectedMonth)}

      <div class="tabs-bar no-print">
        <button class="tab-btn ${ui.liqTab === 'lista' ? 'active' : ''}" onclick="SIGCHApp.setLiqTab('lista')">
          Historial (${myLiqs.length})
        </button>
        <button class="tab-btn ${ui.liqTab === 'detalle' ? 'active' : ''}" onclick="SIGCHApp.setLiqTab('detalle')">
          Vista Espejo Pre-Recibo
        </button>
        <button class="tab-btn ${ui.liqTab === 'simulador' ? 'active' : ''}" onclick="SIGCHApp.setLiqTab('simulador')">
          Simulador en Vivo
        </button>
      </div>

      ${ui.liqTab === 'lista' ? renderLiqLista(myLiqs) : ui.liqTab === 'simulador' ? renderLiqSimulador() : renderLiqDetalle()}
    `;
  }

  function renderLiqLista(list) {
    return `
      <div class="card">
        <div class="toolbar">
          <div class="toolbar-group">
            <select class="form-control" style="width:auto" onchange="SIGCHApp.setLiqFilter('anio', this.value)">
              <option value="todos" ${ui.liqFilterAnio === 'todos' ? 'selected' : ''}>Todos los años</option>
              <option value="2026" ${ui.liqFilterAnio === '2026' ? 'selected' : ''}>2026</option>
              <option value="2027" ${ui.liqFilterAnio === '2027' ? 'selected' : ''}>2027</option>
            </select>
            <select class="form-control" style="width:auto" onchange="SIGCHApp.setLiqFilter('tipo', this.value)">
              <option value="todos" ${ui.liqFilterTipo === 'todos' ? 'selected' : ''}>Todos los tipos</option>
              <option value="q1" ${ui.liqFilterTipo === 'q1' ? 'selected' : ''}>1.ª Quincena</option>
              <option value="q2" ${ui.liqFilterTipo === 'q2' ? 'selected' : ''}>2.ª Quincena</option>
              <option value="mensual" ${ui.liqFilterTipo === 'mensual' ? 'selected' : ''}>Mensual</option>
            </select>
            <select class="form-control" style="width:auto" onchange="SIGCHApp.setLiqFilter('estado', this.value)">
              <option value="todos" ${ui.liqFilterEstado === 'todos' ? 'selected' : ''}>Todos los estados</option>
              <option value="borrador" ${ui.liqFilterEstado === 'borrador' ? 'selected' : ''}>Borrador</option>
              <option value="cerrada" ${ui.liqFilterEstado === 'cerrada' ? 'selected' : ''}>Cerrada</option>
              <option value="anulada" ${ui.liqFilterEstado === 'anulada' ? 'selected' : ''}>Anulada</option>
            </select>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Período / Tipo</th>
                <th>Estado</th>
                <th>Horas</th>
                <th class="text-right">Neto Calculado</th>
                <th class="text-right">Neto Oficial</th>
                <th class="text-right">Diferencia</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              ${list.length === 0 ? `
                <tr><td colspan="7" class="text-center" style="padding:36px; color:var(--ink-muted)">
                  No hay liquidaciones para mostrar.
                  <div style="margin-top:12px"><button class="btn btn-sm btn-amber" onclick="SIGCHApp.openNuevaLiqModal()">+ Emitir primera liquidación</button></div>
                </td></tr>
              ` : list.map((l) => {
                const d = resolverDatosLiquidacion(l);
                const neto = d ? d.totales.neto : 0;
                const diff = l.netoOficial !== null && l.netoOficial !== undefined ? (neto - l.netoOficial) : null;
                return `
                  <tr>
                    <td>
                      <div style="font-weight:600">${E.formatearPeriodo(l.periodo, l.tipo)}</div>
                      <div class="field-hint">${d ? escapeHtml(d.escala.nombre) : 'Sin escala'}</div>
                    </td>
                    <td>
                      ${l.estado === 'cerrada' ? '<span class="badge badge-emerald">Cerrada</span>'
                        : l.estado === 'anulada' ? '<span class="badge badge-danger">Anulada</span>'
                        : '<span class="badge badge-amber">Borrador (vivo)</span>'}
                    </td>
                    <td class="mono">${d ? E.formatearHoras(d.resumenHoras.centesimasTotales) : '—'}</td>
                    <td class="text-right mono" style="font-weight:600">${E.formatearPesos(neto)}</td>
                    <td class="text-right mono">${l.netoOficial !== null ? E.formatearPesos(l.netoOficial) : '—'}</td>
                    <td class="text-right mono">
                      ${diff === null ? '—' : `<span class="badge ${diff === 0 ? 'badge-emerald' : 'badge-amber'}">${diff === 0 ? '$ 0,00 · Exacto' : E.formatearPesos(diff)}</span>`}
                    </td>
                    <td class="text-right" style="white-space:nowrap">
                      <button class="btn btn-sm btn-primary" onclick="SIGCHApp.verRecibo(${l.id})">Ver Recibo</button>
                      <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.openEditLiqModal(${l.id})">Editar</button>
                      ${l.estado === 'borrador' ? `<button class="btn btn-sm btn-amber" onclick="SIGCHApp.cerrarLiquidacion(${l.id})">Cerrar</button>` : ''}
                      ${l.estado !== 'anulada' ? `<button class="btn btn-sm btn-danger" onclick="SIGCHApp.anularLiquidacion(${l.id})">Anular</button>` : `<button class="btn btn-sm btn-danger" onclick="SIGCHApp.eliminarLiquidacion(${l.id})">Borrar</button>`}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderReciboEspejoMarkup(calc, meta = {}) {
    const conceptosVisibles = ui.showAllConceptos
      ? calc.conceptos
      : calc.conceptos.filter((c) => c.importe > 0);
    const rem = conceptosVisibles.filter((c) => c.tipo === 'remunerativo');
    const noRem = conceptosVisibles.filter((c) => c.tipo === 'no_remunerativo' || c.tipo === 'redondeo');
    const ret = conceptosVisibles.filter((c) => c.tipo === 'retencion');

    return `
      <div class="recibo-paper">
        <div class="recibo-watermark">
          PRE-RECIBO ESTIMATIVO — SIN VALIDEZ LEGAL · CCT N.º 329/2000 (RAMA SERVICIOS RÁPIDOS)
        </div>

        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:14px">
          <div>
            <div style="font-family:var(--font-serif); font-size:28px; letter-spacing:0.12em; text-transform:uppercase; line-height:1">SIGCH · PRE-RECIBO</div>
            <div style="font-size:11px; color:#5b686a; margin-top:4px">${escapeHtml(calc.escala.nombre)}</div>
          </div>
          <div style="text-align:right">
            <div style="font-size:13px; font-weight:700; text-transform:uppercase">${E.formatearPeriodo(calc.periodo, calc.tipo)}</div>
            <div style="font-size:11px; color:#5b686a">
              ${meta.estado ? `Estado: ${meta.estado.toUpperCase()}` : 'SIMULACIÓN EN VIVO'}
              ${meta.cerradaAt ? ` · Cerrada ${E.formatearFecha(meta.cerradaAt.slice(0, 10))}` : ''}
            </div>
          </div>
        </div>

        <div class="recibo-head-grid">
          <div><span class="lbl">Trabajador</span><span class="val">${escapeHtml(calc.empleado.nombrePlanilla)}</span></div>
          <div><span class="lbl">Legajo / CUIL</span><span class="val mono">${escapeHtml(calc.empleado.legajo || '—')} · ${E.formatearCuil(calc.empleado.cuil)}</span></div>
          <div><span class="lbl">Categoría / Puesto</span><span class="val">${escapeHtml(calc.empleado.puesto.nombre)} (Cód. ${calc.empleado.puesto.codigo})</span></div>
          <div><span class="lbl">Fecha de Ingreso</span><span class="val mono">${E.formatearFecha(calc.empleado.fechaIngreso)}</span></div>
          <div><span class="lbl">Antigüedad Art. 51</span><span class="val mono">${calc.empleado.antiguedadAnios} años (${E.formatearPorcentajeBp(calc.empleado.antiguedadPctBp)})</span></div>
          <div><span class="lbl">Jornada / Obra Social</span><span class="val">${calc.empleado.jornada === 'parcial' ? 'Parcial (Art. 92 ter)' : 'Completa'} · ${escapeHtml(calc.empleado.obraSocial)}</span></div>
        </div>

        <table class="recibo-table">
          <thead>
            <tr>
              <th style="width:62px">Cód.</th>
              <th>Concepto</th>
              <th class="text-right">Unid. / Base</th>
              <th class="text-right">Haberes Rem.</th>
              <th class="text-right">No Remunerat.</th>
              <th class="text-right">Retenciones</th>
            </tr>
          </thead>
          <tbody>
            ${[...rem, ...noRem, ...ret].map((c) => `
              <tr>
                <td class="mono">${c.codigo}</td>
                <td>${escapeHtml(c.descripcion)}</td>
                <td class="text-right mono" style="color:#4b5a5c; font-size:11.5px">
                  ${c.unidades !== null && c.unidades !== undefined ? `${(c.unidades / 100).toFixed(2).replace('.', ',')} hs` : ''}
                  ${c.porcentajeBp ? `${E.formatearPorcentajeBp(c.porcentajeBp)}` : ''}
                </td>
                <td class="text-right mono">${c.tipo === 'remunerativo' ? E.formatearPesos(c.importe) : ''}</td>
                <td class="text-right mono">${(c.tipo === 'no_remunerativo' || c.tipo === 'redondeo') ? E.formatearPesos(c.importe) : ''}</td>
                <td class="text-right mono">${c.tipo === 'retencion' ? E.formatearPesos(c.importe) : ''}</td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3">SUBTOTALES (BRUTO: ${E.formatearPesos(calc.totales.bruto)})</td>
              <td class="text-right mono">${E.formatearPesos(calc.totales.remunerativo)}</td>
              <td class="text-right mono">${E.formatearPesos(calc.totales.noRemunerativo)}</td>
              <td class="text-right mono">${E.formatearPesos(calc.totales.retenciones)}</td>
            </tr>
          </tfoot>
        </table>

        <div class="recibo-neto-bar">
          <div>
            <div style="font-size:9.5px; letter-spacing:0.2em; text-transform:uppercase; color:var(--amber-glow)">Neto a Cobrar (Pesos Argentinos)</div>
            <div style="font-size:11.5px; margin-top:4px; opacity:0.86">SON PESOS: ${escapeHtml(calc.totales.netoEnLetras)}</div>
          </div>
          <div class="mono" style="font-size:28px; font-weight:600; color:var(--stark-white)">
            ${E.formatearPesos(calc.totales.neto)}
          </div>
        </div>

        ${calc.motivoSinPresentismo ? `
          <div style="margin-top:12px; font-size:11.5px; color:#5b686a">
            <strong>Nota presentismo Art. 50:</strong> ${escapeHtml(calc.motivoSinPresentismo)}
          </div>
        ` : ''}

        ${(() => {
          const uid = meta.usuarioId || state.currentUserId;
          const extrasPeriodo = state.jornadas
            .filter((j) => {
              if (j.usuarioId !== uid || !j.fecha.startsWith(calc.periodo) || j.tipo !== 'trabajada') return false;
              const dia = Number(j.fecha.slice(8, 10));
              if (calc.tipo === 'q1' && dia > 15) return false;
              if (calc.tipo === 'q2' && dia < 16) return false;
              return (j.extrasAntesMin > 0 || j.extrasDespuesMin > 0 || (j.gerenteAutoriza && j.gerenteAutoriza.trim() !== ''));
            })
            .sort((a, b) => a.fecha.localeCompare(b.fecha));
          if (extrasPeriodo.length === 0) return '';
          return `
            <div style="margin-top:20px; padding-top:16px; border-top:1px dashed #b9bdb4">
              <div style="font-size:10px; font-weight:700; letter-spacing:0.16em; text-transform:uppercase; color:#10181a; margin-bottom:8px">
                Anexo de Control Personal · Horas Extras y Gerentes Autorizantes (${E.formatearPeriodo(calc.periodo, calc.tipo)})
              </div>
              <table class="recibo-table" style="margin-bottom:0; font-size:11.5px">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Planilla</th>
                    <th>Real</th>
                    <th class="text-right">Entró Antes</th>
                    <th class="text-right">Quedó Desp.</th>
                    <th>Gerente que lo pidió</th>
                  </tr>
                </thead>
                <tbody>
                  ${extrasPeriodo.map((j) => `
                    <tr>
                      <td class="mono">${E.formatearFecha(j.fecha)}</td>
                      <td class="mono">${j.programadoInicio || '—'}–${j.programadoFin || '—'}</td>
                      <td class="mono"><strong>${j.inicio}–${j.fin}</strong></td>
                      <td class="text-right mono">${j.extrasAntesMin > 0 ? `+${j.extrasAntesMin} min` : '—'}</td>
                      <td class="text-right mono">${j.extrasDespuesMin > 0 ? `+${j.extrasDespuesMin} min` : '—'}</td>
                      <td><strong>${escapeHtml(j.gerenteAutoriza || 'Sin indicar')}</strong></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `;
        })()}
      </div>
    `;
  }

  function renderLiqDetalle() {
    const uid = state.currentUserId;
    const myLiqs = state.liquidaciones.filter((l) => l.usuarioId === uid);
    const liq = myLiqs.find((l) => l.id === ui.selectedLiqId) || myLiqs[0];
    if (!liq) {
      return `<div class="card text-center" style="padding:40px">No tenés liquidaciones emitidas aún. <button class="btn btn-amber" onclick="SIGCHApp.openNuevaLiqModal()">Emitir una ahora</button></div>`;
    }
    const calc = resolverDatosLiquidacion(liq);
    if (!calc) {
      return `<div class="card">No se pudo calcular la liquidación (verificá perfil completo y escala vigente).</div>`;
    }
    const diff = liq.netoOficial !== null && liq.netoOficial !== undefined ? (calc.totales.neto - liq.netoOficial) : null;

    return `
      <div class="toolbar no-print">
        <div class="toolbar-group">
          <select class="form-control" style="width:auto" onchange="SIGCHApp.verRecibo(Number(this.value))">
            ${myLiqs.map((x) => `<option value="${x.id}" ${x.id === liq.id ? 'selected' : ''}>${E.formatearPeriodo(x.periodo, x.tipo)} (${x.estado})</option>`).join('')}
          </select>
          <label style="display:inline-flex; align-items:center; gap:6px; font-size:12px; color:var(--ink-secondary); cursor:pointer">
            <input type="checkbox" ${ui.showAllConceptos ? 'checked' : ''} onchange="SIGCHApp.toggleAllConceptos(this.checked)" />
            Ver todos los conceptos (incl. $ 0,00)
          </label>
        </div>
        <div class="toolbar-group">
          <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.openEditLiqModal(${liq.id})">Editar / Neto Oficial</button>
          ${liq.estado === 'borrador' ? `<button class="btn btn-sm btn-amber" onclick="SIGCHApp.cerrarLiquidacion(${liq.id})">Cerrar y Congelar</button>` : ''}
          ${liq.estado !== 'anulada' ? `<button class="btn btn-sm btn-danger" onclick="SIGCHApp.anularLiquidacion(${liq.id})">Anular</button>` : ''}
          <button class="btn btn-sm btn-primary" onclick="window.print()">&#128424; Imprimir / Descargar PDF</button>
        </div>
      </div>

      ${liq.estado === 'anulada' ? `
        <div class="card no-print" style="margin-bottom:16px; border-color:var(--danger); background:rgba(201,100,91,0.12)">
          <strong>LIQUIDACIÓN ANULADA:</strong> ${escapeHtml(liq.motivoAnulacion || 'Sin motivo')}
        </div>
      ` : ''}

      <div class="grid-sidebar-split" style="align-items:start">
        <div>${renderReciboEspejoMarkup(calc, liq)}</div>

        <div class="card no-print">
          <div class="card-header">
            <div>
              <span class="micro-label">Conciliación contra Recibo Oficial</span>
              <h3 class="card-title">Control al Centavo</h3>
            </div>
          </div>

          <div style="margin-bottom:14px">
            <div class="micro-label">Neto calculado SIGCH</div>
            <div class="mono" style="font-size:20px; font-weight:600">${E.formatearPesos(calc.totales.neto)}</div>
          </div>
          <div style="margin-bottom:14px">
            <div class="micro-label">Neto Recibo Oficial</div>
            <div class="mono" style="font-size:20px">${liq.netoOficial !== null ? E.formatearPesos(liq.netoOficial) : 'Sin cargar'}</div>
          </div>
          ${diff !== null ? `
            <div class="card" style="padding:12px; margin-bottom:16px; border-color:${diff === 0 ? 'var(--emerald-ok)' : 'var(--amber-glow)'}; background:${diff === 0 ? 'rgba(92,166,132,0.14)' : 'var(--amber-soft)'}">
              <span class="micro-label">Diferencia</span>
              <div class="mono" style="font-size:18px; font-weight:700; color:${diff === 0 ? '#8ad1af' : 'var(--amber-glow)'}">
                ${diff === 0 ? '$ 0,00 · Conciliación Exacta' : E.formatearPesos(diff)}
              </div>
            </div>
          ` : ''}

          <div class="form-field" style="margin-bottom:12px">
            <label for="quick-neto-oficial">Cargar / actualizar Neto Oficial ($)</label>
            <input id="quick-neto-oficial" type="number" step="0.01" class="form-control mono"
              value="${liq.netoOficial !== null ? (liq.netoOficial / 100).toFixed(2) : ''}" placeholder="Ej. 289219.00" />
          </div>
          <button class="btn btn-amber" style="width:100%" onclick="SIGCHApp.saveQuickNetoOficial(${liq.id})">Guardar Conciliación</button>

          ${liq.observacion ? `
            <div style="margin-top:16px; padding-top:14px; border-top:1px solid var(--border-hairline); font-size:12px; color:var(--ink-secondary)">
              <span class="micro-label">Observación</span>
              <p style="margin:6px 0 0">${escapeHtml(liq.observacion)}</p>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderLiqSimulador() {
    const uid = state.currentUserId;
    const escala = E.resolverEscalaVigente(state.escalas, ui.simPeriodo);
    const perfil = currentPerfil();
    let calc = null;

    if (escala && perfil) {
      if (ui.simManualOverride) {
        calc = E.calcularLiquidacion({
          periodo: ui.simPeriodo,
          tipo: ui.simTipo,
          centesimasTotales: Math.round(Number(ui.simHorasTot || 0) * 100),
          centesimasNocturnas: Math.round(Number(ui.simHorasNoct || 0) * 100),
          centesimasFeriado: Math.round(Number(ui.simHorasFer || 0) * 100),
          centesimasAdicionales50: Math.round(Number(ui.simHorasAdic || 0) * 100),
          centesimasAdicionales100: 0,
          escala,
          perfil,
          presentismoModo: ui.simPresentismo,
          baseRemunerativaQ1ParaPresentismo: ui.simTipo === 'q2' ? 32171687 : 0
        });
      } else {
        calc = calcularLiquidacionViva(uid, ui.simPeriodo, ui.simTipo, ui.simPresentismo);
      }
    }

    return `
      <div class="card no-print" style="margin-bottom:20px">
        <div class="card-header">
          <div>
            <span class="micro-label">RF-L1 · Cálculo en Vivo sin Persistir</span>
            <h2 class="card-title">Parámetros del Simulador</h2>
          </div>
          <button class="btn btn-amber" onclick="SIGCHApp.emitirDesdeSimulador()">Emitir como Borrador</button>
        </div>

        <div class="form-grid" style="grid-template-columns:repeat(4, minmax(0,1fr))">
          <div class="form-field">
            <label>Período (AAAA-MM)</label>
            <input type="month" class="form-control mono" value="${ui.simPeriodo}" onchange="SIGCHApp.updateSim('simPeriodo', this.value)" />
          </div>
          <div class="form-field">
            <label>Tipo de Liquidación</label>
            <select class="form-control" onchange="SIGCHApp.updateSim('simTipo', this.value)">
              <option value="q1" ${ui.simTipo === 'q1' ? 'selected' : ''}>1.ª Quincena (1–15)</option>
              <option value="q2" ${ui.simTipo === 'q2' ? 'selected' : ''}>2.ª Quincena (16–fin)</option>
              <option value="mensual" ${ui.simTipo === 'mensual' ? 'selected' : ''}>Mensual completo</option>
            </select>
          </div>
          <div class="form-field">
            <label>Presentismo Art. 50</label>
            <select class="form-control" onchange="SIGCHApp.updateSim('simPresentismo', this.value)">
              <option value="auto" ${ui.simPresentismo === 'auto' ? 'selected' : ''}>Automático</option>
              <option value="si" ${ui.simPresentismo === 'si' ? 'selected' : ''}>Forzar SÍ (+14%)</option>
              <option value="no" ${ui.simPresentismo === 'no' ? 'selected' : ''}>Forzar NO</option>
            </select>
          </div>
          <div class="form-field" style="justify-content:flex-end">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; padding:10px 0">
              <input type="checkbox" ${ui.simManualOverride ? 'checked' : ''} onchange="SIGCHApp.updateSim('simManualOverride', this.checked)" />
              Probar horas hipotéticas
            </label>
          </div>
        </div>

        ${ui.simManualOverride ? `
          <div class="form-grid" style="grid-template-columns:repeat(4, minmax(0,1fr)); margin-top:14px; padding-top:14px; border-top:1px solid var(--border-hairline)">
            <div class="form-field">
              <label>Horas Totales (ej. 47.81)</label>
              <input type="number" step="0.01" class="form-control mono" value="${ui.simHorasTot}" onchange="SIGCHApp.updateSim('simHorasTot', this.value)" />
            </div>
            <div class="form-field">
              <label>Horas Nocturnas (ej. 1.67)</label>
              <input type="number" step="0.01" class="form-control mono" value="${ui.simHorasNoct}" onchange="SIGCHApp.updateSim('simHorasNoct', this.value)" />
            </div>
            <div class="form-field">
              <label>Horas Feriado (+150%)</label>
              <input type="number" step="0.01" class="form-control mono" value="${ui.simHorasFer}" onchange="SIGCHApp.updateSim('simHorasFer', this.value)" />
            </div>
            <div class="form-field">
              <label>Horas Adicionales (+50%)</label>
              <input type="number" step="0.01" class="form-control mono" value="${ui.simHorasAdic}" onchange="SIGCHApp.updateSim('simHorasAdic', this.value)" />
            </div>
          </div>
        ` : ''}
      </div>

      ${calc ? renderReciboEspejoMarkup(calc) : `<div class="card">No existe una escala vigente para el período ${escapeHtml(ui.simPeriodo)}.</div>`}
    `;
  }

  function openNuevaLiqModal() {
    openModal(`
      <div class="modal-header">
        <div>
          <span class="micro-label">RF-L2 · Emisión de Borrador Recalculable</span>
          <h3>Emitir Nueva Liquidación</h3>
        </div>
        <button class="icon-btn" onclick="SIGCHApp.closeModal()">&times;</button>
      </div>
      <form onsubmit="SIGCHApp.createLiquidacion(event)">
        <div class="modal-body">
          <div class="form-grid">
            <div class="form-field">
              <label for="nl-periodo">Período *</label>
              <input id="nl-periodo" type="month" class="form-control mono" value="${state.selectedMonth}" required />
            </div>
            <div class="form-field">
              <label for="nl-tipo">Tipo *</label>
              <select id="nl-tipo" class="form-control">
                <option value="q1">1.ª Quincena (1–15)</option>
                <option value="q2" selected>2.ª Quincena (16–fin)</option>
                <option value="mensual">Mensual</option>
              </select>
            </div>
            <div class="form-field">
              <label for="nl-pres">Presentismo Art. 50</label>
              <select id="nl-pres" class="form-control">
                <option value="auto">Automático</option>
                <option value="si">Sí (+14%)</option>
                <option value="no">No</option>
              </select>
            </div>
            <div class="form-field">
              <label for="nl-oficial">Neto Oficial opcional ($)</label>
              <input id="nl-oficial" type="number" step="0.01" class="form-control mono" placeholder="Opcional" />
            </div>
            <div class="form-field full">
              <label for="nl-obs">Observación</label>
              <input id="nl-obs" type="text" class="form-control" placeholder="Notas personales sobre este período..." />
            </div>
          </div>
          <div id="nl-err" class="field-error hidden" style="margin-top:10px"></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" onclick="SIGCHApp.closeModal()">Cancelar</button>
          <button type="submit" class="btn btn-amber">Emitir Borrador</button>
        </div>
      </form>
    `);
  }

  function createLiquidacion(ev) {
    ev.preventDefault();
    const uid = state.currentUserId;
    const periodo = document.getElementById('nl-periodo').value;
    const tipo = document.getElementById('nl-tipo').value;
    const presentismoModo = document.getElementById('nl-pres').value;
    const oficialStr = document.getElementById('nl-oficial').value;
    const observacion = document.getElementById('nl-obs').value.trim();
    const errEl = document.getElementById('nl-err');

    const escala = E.resolverEscalaVigente(state.escalas, periodo);
    if (!escala) {
      errEl.textContent = '404 ESCALA_NO_VIGENTE — No hay escala salarial activa para ese período.';
      errEl.classList.remove('hidden');
      return;
    }

    // Validar superposición activa (q1/q2 vs mensual)
    const superpuesta = state.liquidaciones.some((l) => {
      if (l.usuarioId !== uid || l.periodo !== periodo || l.estado === 'anulada') return false;
      if (l.tipo === tipo || l.tipo === 'mensual' || tipo === 'mensual') return true;
      return false;
    });
    if (superpuesta) {
      errEl.textContent = '409 LIQUIDACION_EXISTENTE — Ya existe una liquidación activa que se superpone con ese período y tipo.';
      errEl.classList.remove('hidden');
      return;
    }

    const nueva = {
      id: state.nextIds.liquidacion++,
      usuarioId: uid,
      periodo,
      tipo,
      estado: 'borrador',
      presentismoModo,
      versionEscalaId: escala.id,
      snapshot: null,
      netoOficial: oficialStr !== '' ? Math.round(Number(oficialStr) * 100) : null,
      observacion,
      motivoAnulacion: null,
      cerradaAt: null,
      createdAt: new Date().toISOString()
    };
    state.liquidaciones.push(nueva);
    registrarAuditoria('liquidacion', nueva.id, 'CREAR', `Emisión borrador ${E.formatearPeriodo(periodo, tipo)}`, null, nueva);
    guardarEstado();
    ui.selectedLiqId = nueva.id;
    ui.liqTab = 'detalle';
    closeModal();
    toast('Liquidación emitida en estado borrador.', 'ok');
    render();
  }

  function openEditLiqModal(id) {
    const l = state.liquidaciones.find((x) => x.id === id);
    if (!l) return;
    const esCerrada = l.estado === 'cerrada';
    openModal(`
      <div class="modal-header">
        <div>
          <span class="micro-label">${esCerrada ? 'Snapshot Inmutable (solo Neto Oficial y Obs.)' : 'Editar Borrador'}</span>
          <h3>${E.formatearPeriodo(l.periodo, l.tipo)}</h3>
        </div>
        <button class="icon-btn" onclick="SIGCHApp.closeModal()">&times;</button>
      </div>
      <form onsubmit="SIGCHApp.saveEditLiq(event, ${l.id})">
        <div class="modal-body">
          <div class="form-grid">
            <div class="form-field">
              <label for="el-pres">Presentismo Art. 50</label>
              <select id="el-pres" class="form-control" ${esCerrada ? 'disabled' : ''}>
                <option value="auto" ${l.presentismoModo === 'auto' ? 'selected' : ''}>Automático</option>
                <option value="si" ${l.presentismoModo === 'si' ? 'selected' : ''}>Sí (+14%)</option>
                <option value="no" ${l.presentismoModo === 'no' ? 'selected' : ''}>No</option>
              </select>
            </div>
            <div class="form-field">
              <label for="el-oficial">Neto del Recibo Oficial ($)</label>
              <input id="el-oficial" type="number" step="0.01" class="form-control mono"
                value="${l.netoOficial !== null ? (l.netoOficial / 100).toFixed(2) : ''}" placeholder="Ej. 289219.00" />
            </div>
            <div class="form-field full">
              <label for="el-obs">Observación</label>
              <textarea id="el-obs" class="form-control" rows="3">${escapeHtml(l.observacion || '')}</textarea>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" onclick="SIGCHApp.closeModal()">Cancelar</button>
          <button type="submit" class="btn btn-amber">Guardar Cambios</button>
        </div>
      </form>
    `);
  }

  function saveEditLiq(ev, id) {
    ev.preventDefault();
    const l = state.liquidaciones.find((x) => x.id === id);
    if (!l) return;
    const antes = { presentismoModo: l.presentismoModo, netoOficial: l.netoOficial, observacion: l.observacion };
    if (l.estado === 'borrador') {
      l.presentismoModo = document.getElementById('el-pres').value;
    }
    const ofVal = document.getElementById('el-oficial').value;
    l.netoOficial = ofVal !== '' ? Math.round(Number(ofVal) * 100) : null;
    l.observacion = document.getElementById('el-obs').value.trim();
    registrarAuditoria('liquidacion', id, 'EDITAR', `Actualización liquidación ${E.formatearPeriodo(l.periodo, l.tipo)}`, antes, { presentismoModo: l.presentismoModo, netoOficial: l.netoOficial, observacion: l.observacion });
    guardarEstado();
    closeModal();
    toast('Liquidación actualizada.', 'ok');
    render();
  }

  function cerrarLiquidacion(id) {
    const l = state.liquidaciones.find((x) => x.id === id);
    if (!l || l.estado !== 'borrador') return;
    const calc = calcularLiquidacionViva(l.usuarioId, l.periodo, l.tipo, l.presentismoModo);
    if (!calc) { toast('No se puede cerrar sin escala vigente o perfil completo.', 'err'); return; }
    openConfirmDialog({
      titulo: 'Cerrar y Congelar Liquidación',
      mensaje: `Al cerrar ${E.formatearPeriodo(l.periodo, l.tipo)} por un neto de ${E.formatearPesos(calc.totales.neto)}, se guardará un snapshot inmutable y quedarán bloqueadas las jornadas de esas fechas. ¿Continuar?`,
      confirmarTexto: 'Cerrar Liquidación',
      onConfirm: () => {
        l.snapshot = JSON.parse(JSON.stringify(calc));
        l.versionEscalaId = calc.escala.id;
        l.estado = 'cerrada';
        l.cerradaAt = new Date().toISOString();
        registrarAuditoria('liquidacion', id, 'CERRAR', `Cierre inmutable ${E.formatearPeriodo(l.periodo, l.tipo)} — Neto ${E.formatearPesos(calc.totales.neto)}`, { estado: 'borrador' }, { estado: 'cerrada', neto: calc.totales.neto });
        guardarEstado();
        toast('Liquidación cerrada y congelada correctamente.', 'ok');
        render();
      }
    });
  }

  function anularLiquidacion(id) {
    const l = state.liquidaciones.find((x) => x.id === id);
    if (!l || l.estado === 'anulada') return;
    openConfirmDialog({
      titulo: 'Anular Liquidación',
      mensaje: `La anulación marca ${E.formatearPeriodo(l.periodo, l.tipo)} como anulada (sin borrarla) y libera el período para editar jornadas o emitir una nueva.`,
      confirmarTexto: 'Anular Liquidación',
      peligro: true,
      pedirMotivo: true,
      onConfirm: (motivo) => {
        const antesEstado = l.estado;
        if (!l.snapshot) {
          l.snapshot = calcularLiquidacionViva(l.usuarioId, l.periodo, l.tipo, l.presentismoModo);
        }
        l.estado = 'anulada';
        l.motivoAnulacion = motivo;
        registrarAuditoria('liquidacion', id, 'ANULAR', `Anulación ${E.formatearPeriodo(l.periodo, l.tipo)}: ${motivo}`, { estado: antesEstado }, { estado: 'anulada', motivo });
        guardarEstado();
        toast('Liquidación anulada. El período quedó liberado.', 'ok');
        render();
      }
    });
  }

  function eliminarLiquidacion(id) {
    const l = state.liquidaciones.find((x) => x.id === id);
    if (!l) return;
    openConfirmDialog({
      titulo: 'Eliminar Registro de Liquidación',
      mensaje: `¿Eliminar definitivamente el registro de ${E.formatearPeriodo(l.periodo, l.tipo)}?`,
      confirmarTexto: 'Eliminar',
      peligro: true,
      onConfirm: () => {
        state.liquidaciones = state.liquidaciones.filter((x) => x.id !== id);
        registrarAuditoria('liquidacion', id, 'ELIMINAR', `Eliminación registro liquidación ${E.formatearPeriodo(l.periodo, l.tipo)}`, l, null);
        guardarEstado();
        toast('Registro eliminado.', 'ok');
        render();
      }
    });
  }

  // ==========================================================================
  // 5. CONVENIO Y ESCALAS SALARIALES — CRUD + IMPORTADOR IA (RF-E1..E6)
  // ==========================================================================
  function renderConvenio() {
    const escala = E.resolverEscalaVigente(state.escalas, ui.convPeriodo);
    const perfil = currentPerfil();
    const admin = isAdmin();

    return `
      <section class="page-banner">
        <div>
          <span class="micro-label" style="color:var(--amber-glow)">CCT N.º 329/2000 · Federación de Trabajadores Pasteleros</span>
          <h1>Convenio y Escalas</h1>
          <p>Escalas versionadas por vigencia mensual (16 categorías oficiales), adicional nocturno Art. 54 y comparativa inteligente «Antes vs. Después» vía PDF Gemini.</p>
        </div>
        <div class="page-banner-actions">
          ${admin ? `
            <button class="btn btn-amber" onclick="SIGCHApp.openEscalaModal(null)">+ Nueva Escala Manual</button>
            <button class="btn" onclick="SIGCHApp.setConvTab('importar')">Importar PDF Convenio (IA)</button>
          ` : '<span class="badge badge-amber">Solo lectura (cambiá a Admin arriba para editar escalas)</span>'}
        </div>
      </section>

      ${renderCategoriaMcBar(ui.convPeriodo)}

      <div class="tabs-bar">
        <button class="tab-btn ${ui.convTab === 'vigente' ? 'active' : ''}" onclick="SIGCHApp.setConvTab('vigente')">Escala Vigente</button>
        <button class="tab-btn ${ui.convTab === 'versiones' ? 'active' : ''}" onclick="SIGCHApp.setConvTab('versiones')">Historial de Versiones (${state.escalas.length})</button>
        ${admin ? `<button class="tab-btn ${ui.convTab === 'importar' ? 'active' : ''}" onclick="SIGCHApp.setConvTab('importar')">Importar PDF Convenio (IA)</button>` : ''}
      </div>

      ${ui.convTab === 'vigente' ? renderConvenioVigente(escala, perfil)
        : ui.convTab === 'versiones' ? renderConvenioVersiones(admin)
        : renderImportadorConvenio()}
    `;
  }

  function renderConvenioVigente(escala, perfil) {
    if (!escala) {
      return `
        <div class="card">
          <div class="toolbar">
            <input type="month" class="form-control mono" style="width:auto" value="${ui.convPeriodo}" onchange="SIGCHApp.setConvPeriodo(this.value)" />
          </div>
          <p style="color:var(--ink-muted)">404 ESCALA_NO_VIGENTE — No existe ninguna escala con vigencia igual o anterior a ${escapeHtml(ui.convPeriodo)}.</p>
        </div>
      `;
    }
    const p = escala.parametros;
    return `
      <div class="card" style="margin-bottom:18px">
        <div class="toolbar">
          <div>
            <span class="micro-label">Escala resuelta para ${E.formatearPeriodo(ui.convPeriodo)}</span>
            <h2 class="card-title" style="margin-top:4px">${escapeHtml(escala.nombre)}</h2>
            <div class="field-hint">Vigencia desde <strong>${E.formatearPeriodo(escala.vigenciaDesde)}</strong> · Origen: ${escala.origen.toUpperCase()}</div>
          </div>
          <div class="toolbar-group">
            <label class="micro-label">Consultar período:</label>
            <input type="month" class="form-control mono" style="width:auto" value="${ui.convPeriodo}" onchange="SIGCHApp.setConvPeriodo(this.value)" />
            ${isAdmin() ? `<button class="btn btn-sm" onclick="SIGCHApp.openEscalaModal(${escala.id})">Editar Escala</button>` : ''}
          </div>
        </div>

        <div class="kpi-grid" style="margin-bottom:20px">
          <div class="kpi-card accent-indigo">
            <span class="micro-label">Adic. Nocturno Art. 54</span>
            <div class="kpi-value" style="font-size:19px">${E.formatearPesos(p.adicNocturnoHora)}/h</div>
            <div class="kpi-sub">No Rem: ${E.formatearPesos(p.adicNocturnoNoRemHora)}/h · Recargo ${E.formatearPorcentajeBp(p.pctRecargoNocturno)}</div>
          </div>
          <div class="kpi-card accent-emerald">
            <span class="micro-label">Presentismo & Antigüedad</span>
            <div class="kpi-value" style="font-size:19px">${E.formatearPorcentajeBp(p.pctPresentismo)} / ${E.formatearPorcentajeBp(p.pctAntiguedadPorAnio)}</div>
            <div class="kpi-sub">Art. 50 · Art. 51 desde ${p.aniosMinimosAntiguedad} años</div>
          </div>
          <div class="kpi-card accent-amber">
            <span class="micro-label">Feriados & Adicionales</span>
            <div class="kpi-value" style="font-size:19px">+${E.formatearPorcentajeBp(p.pctRecargoFeriado)}</div>
            <div class="kpi-sub">Art. 63 · Adic. +${E.formatearPorcentajeBp(p.pctRecargoHoraAdicional)} / +${E.formatearPorcentajeBp(p.pctRecargoHoraAdicionalFeriado)}</div>
          </div>
          <div class="kpi-card accent-teal">
            <span class="micro-label">Retenciones de Ley</span>
            <div class="kpi-value" style="font-size:19px">11% · 3% · 3% · 3%</div>
            <div class="kpi-sub">Jub · Ley 19032 · Sindical · OS (${p.obraSocialEnQuincena.toUpperCase()})</div>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Puestos / Categorías (Código)</th>
                <th class="text-right">Básico Mensual</th>
                <th class="text-right">No Rem. Mensual</th>
                <th class="text-right">Valor Hora</th>
                <th class="text-right">No Rem. Hora</th>
              </tr>
            </thead>
            <tbody>
              ${escala.filas.map((f) => {
                const esMiPuesto = perfil && f.puestos.some((x) => Number(x.codigo) === Number(perfil.codigoPuesto));
                return `
                  <tr class="${esMiPuesto ? 'highlight-row' : ''}">
                    <td class="mono">${f.orden}</td>
                    <td>
                      ${f.puestos.map((x) => `
                        <span style="${perfil && Number(x.codigo) === Number(perfil.codigoPuesto) ? 'color:var(--amber-glow); font-weight:700' : ''}">
                          ${escapeHtml(x.nombre)} (${x.codigo})
                        </span>
                      `).join(' · ')}
                      ${esMiPuesto ? ' <span class="badge badge-amber">Tu Puesto</span>' : ''}
                    </td>
                    <td class="text-right mono">${E.formatearPesos(f.basicoMensual)}</td>
                    <td class="text-right mono">${E.formatearPesos(f.noRemMensual)}</td>
                    <td class="text-right mono" style="font-weight:600; color:var(--stark-white)">${E.formatearPesos(f.valorHora)}</td>
                    <td class="text-right mono">${E.formatearPesos(f.noRemHora)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderConvenioVersiones(admin) {
    const sorted = [...state.escalas].sort((a, b) => b.vigenciaDesde.localeCompare(a.vigenciaDesde));
    return `
      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Vigencia</th>
                <th>Nombre de Versión</th>
                <th>Origen</th>
                <th class="text-center">Filas</th>
                <th class="text-right">Valor Hora Puesto 30</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              ${sorted.map((sc) => {
                const enUso = escalaEnUsoPorCerrada(sc.id);
                const p30 = E.buscarFilaPuesto(sc, 30);
                return `
                  <tr>
                    <td class="mono" style="font-weight:600">${sc.vigenciaDesde}</td>
                    <td>
                      <div>${escapeHtml(sc.nombre)}</div>
                      <div class="field-hint">Creada por ${escapeHtml(sc.creadoPor || 'Admin')}</div>
                    </td>
                    <td><span class="badge ${sc.origen === 'pdf_ia' ? 'badge-indigo' : 'badge-teal'}">${sc.origen}</span></td>
                    <td class="text-center mono">${sc.filas.length}</td>
                    <td class="text-right mono">${p30 ? E.formatearPesos(p30.fila.valorHora) : '—'}</td>
                    <td>
                      ${!sc.activa ? '<span class="badge badge-danger">Inactiva</span>'
                        : enUso ? '<span class="badge badge-amber">En uso (inmutable)</span>'
                        : '<span class="badge badge-emerald">Activa</span>'}
                    </td>
                    <td class="text-right" style="white-space:nowrap">
                      <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.setConvPeriodo('${sc.vigenciaDesde}'); SIGCHApp.setConvTab('vigente')">Consultar</button>
                      ${admin ? `
                        <button class="btn btn-sm btn-ghost" ${enUso ? 'disabled title="409 ESCALA_EN_USO"' : ''} onclick="SIGCHApp.openEscalaModal(${sc.id})">Editar</button>
                        <button class="btn btn-sm btn-danger" ${enUso ? 'disabled title="409 ESCALA_EN_USO"' : ''} onclick="SIGCHApp.deleteEscala(${sc.id})">Eliminar</button>
                      ` : ''}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openEscalaModal(escalaId = null) {
    if (!isAdmin()) { toast('403 SIN_PERMISO', 'err'); return; }
    const existing = escalaId ? state.escalas.find((e) => e.id === escalaId) : null;
    if (existing && escalaEnUsoPorCerrada(existing.id)) {
      toast('409 ESCALA_EN_USO — No se puede modificar una versión referenciada por liquidaciones cerradas.', 'err');
      return;
    }

    const base = existing || [...state.escalas].sort((a, b) => b.vigenciaDesde.localeCompare(a.vigenciaDesde))[0];
    const draftFilas = base.filas.map((f) => ({
      orden: f.orden,
      puestosTexto: f.puestos.map((p) => `${p.nombre} (${p.codigo})`).join(', '),
      basico: (f.basicoMensual / 100).toFixed(2),
      noRem: (f.noRemMensual / 100).toFixed(2),
      vHora: (f.valorHora / 100).toFixed(2),
      nrHora: (f.noRemHora / 100).toFixed(2)
    }));

    openModal(`
      <div class="modal-header">
        <div>
          <span class="micro-label">${existing ? 'Editar Versión de Escala' : 'Alta Manual (Clonando Escala Base)'}</span>
          <h3>${existing ? escapeHtml(existing.nombre) : 'Nueva Escala Salarial'}</h3>
        </div>
        <button class="icon-btn" onclick="SIGCHApp.closeModal()">&times;</button>
      </div>
      <form onsubmit="SIGCHApp.saveEscala(event, ${existing ? existing.id : 'null'})">
        <div class="modal-body">
          <div class="form-grid" style="margin-bottom:18px">
            <div class="form-field">
              <label for="ef-nombre">Nombre de versión *</label>
              <input id="ef-nombre" class="form-control" required value="${escapeHtml(existing ? existing.nombre : 'Escala Diciembre 2026 — Servicios Rápidos')}" />
            </div>
            <div class="form-field">
              <label for="ef-vigencia">Vigencia desde (AAAA-MM) *</label>
              <input id="ef-vigencia" type="month" class="form-control mono" required value="${existing ? existing.vigenciaDesde : '2026-12'}" />
            </div>
            <div class="form-field">
              <label for="ef-noct">Adic. Nocturno Hora Art. 54 ($)</label>
              <input id="ef-noct" type="number" step="0.01" class="form-control mono" required value="${(base.parametros.adicNocturnoHora / 100).toFixed(2)}" />
            </div>
            <div class="form-field">
              <label for="ef-noct-nr">Adic. Nocturno No Rem Hora ($)</label>
              <input id="ef-noct-nr" type="number" step="0.01" class="form-control mono" required value="${(base.parametros.adicNocturnoNoRemHora / 100).toFixed(2)}" />
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px">
            <span class="micro-label">Categorías de la escala (editables)</span>
            <button type="button" class="btn btn-sm" onclick="SIGCHApp.addEscalaModalRow()">+ Agregar Categoría</button>
          </div>

          <div class="table-wrap" style="max-height:300px; overflow-y:auto">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Puestos: Nombre (código)</th>
                  <th class="text-right">Básico ($)</th>
                  <th class="text-right">No Rem ($)</th>
                  <th class="text-right">Valor Hora ($)</th>
                  <th class="text-right">NR Hora ($)</th>
                  <th></th>
                </tr>
              </thead>
              <tbody id="escala-rows-tbody">
                ${draftFilas.map((r) => `
                  <tr>
                    <td><input class="form-control ef-puestos" style="padding:6px 8px; min-width:220px" value="${escapeHtml(r.puestosTexto)}" required /></td>
                    <td><input type="number" step="0.01" class="form-control mono ef-basico" style="padding:6px 8px; width:125px" value="${r.basico}" required /></td>
                    <td><input type="number" step="0.01" class="form-control mono ef-norem" style="padding:6px 8px; width:110px" value="${r.noRem}" required /></td>
                    <td><input type="number" step="0.01" class="form-control mono ef-vhora" style="padding:6px 8px; width:105px" value="${r.vHora}" required /></td>
                    <td><input type="number" step="0.01" class="form-control mono ef-nrhora" style="padding:6px 8px; width:95px" value="${r.nrHora}" required /></td>
                    <td><button type="button" class="btn btn-sm btn-danger" onclick="this.closest('tr').remove()">&times;</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div id="ef-err" class="field-error hidden" style="margin-top:10px"></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" onclick="SIGCHApp.closeModal()">Cancelar</button>
          <button type="submit" class="btn btn-amber">${existing ? 'Guardar Escala' : 'Crear Versión'}</button>
        </div>
      </form>
    `, true);
  }

  function addEscalaModalRow() {
    const tb = document.getElementById('escala-rows-tbody');
    if (!tb) return;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><input class="form-control ef-puestos" style="padding:6px 8px; min-width:220px" placeholder="Nuevo Puesto (99)" required /></td>
      <td><input type="number" step="0.01" class="form-control mono ef-basico" style="padding:6px 8px; width:125px" value="1300000.00" required /></td>
      <td><input type="number" step="0.01" class="form-control mono ef-norem" style="padding:6px 8px; width:110px" value="28600.00" required /></td>
      <td><input type="number" step="0.01" class="form-control mono ef-vhora" style="padding:6px 8px; width:105px" value="6842.11" required /></td>
      <td><input type="number" step="0.01" class="form-control mono ef-nrhora" style="padding:6px 8px; width:95px" value="150.53" required /></td>
      <td><button type="button" class="btn btn-sm btn-danger" onclick="this.closest('tr').remove()">&times;</button></td>
    `;
    tb.appendChild(tr);
  }

  function parsePuestosTexto(str, fallbackIdx) {
    const parts = str.split(',').map((s) => s.trim()).filter(Boolean);
    return parts.map((item, i) => {
      const m = item.match(/^(.*?)\s*\((\d+)\)$/);
      if (m) return { nombre: m[1].trim(), codigo: Number(m[2]) };
      return { nombre: item, codigo: 100 + fallbackIdx * 10 + i };
    });
  }

  function saveEscala(ev, editId) {
    ev.preventDefault();
    const nombre = document.getElementById('ef-nombre').value.trim();
    const vigenciaDesde = document.getElementById('ef-vigencia').value;
    const adicNoct = Math.round(Number(document.getElementById('ef-noct').value) * 100);
    const adicNoctNr = Math.round(Number(document.getElementById('ef-noct-nr').value) * 100);
    const errEl = document.getElementById('ef-err');

    const dup = state.escalas.some((e) => e.activa && e.vigenciaDesde === vigenciaDesde && e.id !== editId);
    if (dup) {
      errEl.textContent = '409 VIGENCIA_DUPLICADA — Ya existe una escala activa para esa vigencia.';
      errEl.classList.remove('hidden');
      return;
    }

    const trs = Array.from(document.querySelectorAll('#escala-rows-tbody tr'));
    if (trs.length === 0) {
      errEl.textContent = 'Debe existir al menos una fila en la escala.';
      errEl.classList.remove('hidden');
      return;
    }

    const seenCodes = new Set();
    const filas = [];
    for (let i = 0; i < trs.length; i++) {
      const tr = trs[i];
      const puestos = parsePuestosTexto(tr.querySelector('.ef-puestos').value, i + 1);
      for (const p of puestos) {
        if (seenCodes.has(p.codigo)) {
          errEl.textContent = `Código de puesto duplicado (${p.codigo}) dentro de la misma versión.`;
          errEl.classList.remove('hidden');
          return;
        }
        seenCodes.add(p.codigo);
      }
      const basicoMensual = Math.round(Number(tr.querySelector('.ef-basico').value) * 100);
      const noRemMensual = Math.round(Number(tr.querySelector('.ef-norem').value) * 100);
      const valorHora = Math.round(Number(tr.querySelector('.ef-vhora').value) * 100);
      const noRemHora = Math.round(Number(tr.querySelector('.ef-nrhora').value) * 100);
      filas.push({ orden: i + 1, puestos, basicoMensual, noRemMensual, valorHora, noRemHora, baseObraSocialMensual: basicoMensual });
    }

    if (editId) {
      const idx = state.escalas.findIndex((e) => e.id === editId);
      const antes = state.escalas[idx];
      state.escalas[idx] = {
        ...antes,
        nombre,
        vigenciaDesde,
        parametros: { ...antes.parametros, adicNocturnoHora: adicNoct, adicNocturnoNoRemHora: adicNoctNr },
        filas
      };
      registrarAuditoria('escala', editId, 'EDITAR', `Edición escala "${nombre}" (${vigenciaDesde})`, { vigenciaDesde: antes.vigenciaDesde }, { vigenciaDesde, filas: filas.length });
      toast('Escala salarial actualizada.', 'ok');
    } else {
      const nueva = {
        id: state.nextIds.escala++,
        nombre,
        convenio: '329/2000',
        rama: 'Servicios Rápidos',
        vigenciaDesde,
        origen: 'manual',
        parcial: false,
        activa: true,
        creadoPor: currentUser().nombre,
        createdAt: new Date().toISOString(),
        parametros: { ...E.PARAMETROS_BASE, adicNocturnoHora: adicNoct, adicNocturnoNoRemHora: adicNoctNr },
        filas
      };
      state.escalas.push(nueva);
      registrarAuditoria('escala', nueva.id, 'CREAR', `Alta manual escala "${nombre}" (${vigenciaDesde})`, null, { vigenciaDesde, filas: filas.length });
      toast('Nueva versión de escala creada.', 'ok');
    }

    ui.convPeriodo = vigenciaDesde;
    guardarEstado();
    closeModal();
    render();
  }

  function deleteEscala(id) {
    if (!isAdmin()) { toast('403 SIN_PERMISO', 'err'); return; }
    if (escalaEnUsoPorCerrada(id)) {
      toast('409 ESCALA_EN_USO — Esta escala está asociada a liquidaciones cerradas y no puede eliminarse.', 'err');
      return;
    }
    const sc = state.escalas.find((e) => e.id === id);
    openConfirmDialog({
      titulo: 'Eliminar Versión de Escala',
      mensaje: `¿Eliminar la versión "${sc.nombre}" (${sc.vigenciaDesde})?`,
      confirmarTexto: 'Eliminar',
      peligro: true,
      onConfirm: () => {
        state.escalas = state.escalas.filter((e) => e.id !== id);
        registrarAuditoria('escala', id, 'ELIMINAR', `Eliminación escala "${sc.nombre}"`, { vigenciaDesde: sc.vigenciaDesde }, null);
        guardarEstado();
        toast('Versión de escala eliminada.', 'ok');
        render();
      }
    });
  }

  // --- Importador PDF de Convenio con Comparativa Antes vs Después (RF-E3..E5) ---
  function renderImportadorConvenio() {
    if (ui.importConvenioStep === 'loading') {
      return `
        <div class="card" style="text-align:center; padding:54px 24px">
          <span class="micro-label" style="color:var(--amber-glow)">Google Gemini 2.5 Flash · Extracción de Escala CCT 329/2000</span>
          <h2 class="serif" style="font-size:30px; margin:10px 0 8px">Leyendo PDF paritario y armando comparativa...</h2>
          <p style="color:var(--ink-secondary)">Convirtiendo a centavos, validando relación básico/190 (±1%) y comparando contra la escala vigente.</p>
        </div>
      `;
    }

    if (ui.importConvenioStep === 'review' && ui.importConvenioDraft) {
      const d = ui.importConvenioDraft;
      const vigente = [...state.escalas].sort((a, b) => b.vigenciaDesde.localeCompare(a.vigenciaDesde))[0];
      return `
        <div class="card">
          <div class="card-header">
            <div>
              <span class="micro-label" style="color:var(--amber-glow)">RF-E4 · Comparativa Antes vs. Después (Todo Editable)</span>
              <h2 class="card-title">${escapeHtml(d.nombre)}</h2>
            </div>
            <div class="toolbar-group">
              <label class="micro-label">Vigencia desde:</label>
              <input type="month" class="form-control mono" style="width:auto" value="${d.vigenciaDesde}" onchange="SIGCHApp.setImportConvVigencia(this.value)" />
            </div>
          </div>

          <div class="table-wrap" style="margin-bottom:18px">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Puestos</th>
                  <th class="text-right">Valor Hora Anterior</th>
                  <th class="text-right">Valor Hora Nuevo ($)</th>
                  <th class="text-right">Variación</th>
                  <th class="text-right">No Rem Hora Nuevo ($)</th>
                </tr>
              </thead>
              <tbody>
                ${d.filas.map((f, idx) => {
                  const prev = vigente ? E.buscarFilaPuesto(vigente, f.puestos[0].codigo)?.fila : null;
                  const diff = prev ? (f.valorHora - prev.valorHora) : 0;
                  const pct = prev && prev.valorHora ? ((diff / prev.valorHora) * 100) : 0;
                  return `
                    <tr>
                      <td>${f.puestos.map((p) => `${escapeHtml(p.nombre)} (${p.codigo})`).join(' · ')}</td>
                      <td class="text-right mono" style="color:var(--ink-muted)">${prev ? E.formatearPesos(prev.valorHora) : 'Nuevo'}</td>
                      <td class="text-right">
                        <input type="number" step="0.01" class="form-control mono" style="padding:5px 8px; width:120px; text-align:right; display:inline-block"
                          value="${(f.valorHora / 100).toFixed(2)}" onchange="SIGCHApp.editImportConvRow(${idx}, 'valorHora', this.value)" />
                      </td>
                      <td class="text-right mono">
                        <span class="badge ${pct > 25 ? 'badge-danger' : 'badge-emerald'}">+${pct.toFixed(2).replace('.', ',')}%</span>
                      </td>
                      <td class="text-right">
                        <input type="number" step="0.01" class="form-control mono" style="padding:5px 8px; width:105px; text-align:right; display:inline-block"
                          value="${(f.noRemHora / 100).toFixed(2)}" onchange="SIGCHApp.editImportConvRow(${idx}, 'noRemHora', this.value)" />
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>

          <div style="display:flex; justify-content:space-between; gap:12px">
            <button class="btn btn-ghost" onclick="SIGCHApp.descartarImportConvenio()">Descartar</button>
            <button class="btn btn-amber" onclick="SIGCHApp.confirmarImportConvenio()">Confirmar y Aplicar Nueva Vigencia</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="card">
        <div class="card-header">
          <div>
            <span class="micro-label">RF-E3 · Actualización Paritaria con IA</span>
            <h2 class="card-title">Subir PDF de Escala Salarial</h2>
          </div>
        </div>
        <label class="dropzone" for="pdf-convenio-input" style="display:block">
          <div style="font-size:28px; margin-bottom:10px; color:var(--amber-glow)">&#167;</div>
          <div style="font-family:var(--font-serif); font-size:22px; margin-bottom:6px">Subí el PDF oficial del Sindicato Pasteleros</div>
          <div class="field-hint">Gemini extraerá las 16 categorías, el Art. 54 y generará la comparativa contra la escala vigente antes de aplicar.</div>
          <input id="pdf-convenio-input" type="file" accept="application/pdf" class="hidden" onchange="SIGCHApp.runSimulatedConvenioImport(this.files[0]?.name)" />
        </label>
        <div style="margin-top:16px">
          <button class="btn btn-amber" onclick="SIGCHApp.runSimulatedConvenioImport('Escala_CCT329_Diciembre_2026.pdf')">
            Simular Extracción Paritaria Diciembre 2026 (+4,5%)
          </button>
        </div>
      </div>
    `;
  }

  function runSimulatedConvenioImport(fileName = 'Escala_Diciembre_2026.pdf') {
    ui.importConvenioStep = 'loading';
    render();
    setTimeout(() => {
      const base = [...state.escalas].sort((a, b) => b.vigenciaDesde.localeCompare(a.vigenciaDesde))[0];
      const factor = 1.045;
      ui.importConvenioDraft = {
        archivoNombre: fileName,
        nombre: 'Escala Oficial Diciembre 2026 — Servicios Rápidos (IA)',
        vigenciaDesde: '2026-12',
        parametros: {
          ...base.parametros,
          adicNocturnoHora: Math.round(base.parametros.adicNocturnoHora * factor),
          adicNocturnoNoRemHora: Math.round(base.parametros.adicNocturnoNoRemHora * factor)
        },
        filas: base.filas.map((f) => ({
          ...f,
          puestos: f.puestos.map((p) => ({ ...p })),
          basicoMensual: Math.round((f.basicoMensual * factor) / 100) * 100,
          noRemMensual: Math.round((f.noRemMensual * factor) / 100) * 100,
          valorHora: Math.round(f.valorHora * factor),
          noRemHora: Math.round(f.noRemHora * factor),
          baseObraSocialMensual: Math.round((f.basicoMensual * factor) / 100) * 100
        }))
      };
      ui.importConvenioStep = 'review';
      render();
    }, 650);
  }

  function confirmarImportConvenio() {
    const d = ui.importConvenioDraft;
    if (!d) return;
    if (state.escalas.some((e) => e.activa && e.vigenciaDesde === d.vigenciaDesde)) {
      toast('409 VIGENCIA_DUPLICADA — Ya existe una escala activa para esa vigencia. Cambiá el mes de vigencia.', 'err');
      return;
    }
    const nueva = {
      id: state.nextIds.escala++,
      nombre: d.nombre,
      convenio: '329/2000',
      rama: 'Servicios Rápidos',
      vigenciaDesde: d.vigenciaDesde,
      origen: 'pdf_ia',
      parcial: false,
      activa: true,
      creadoPor: currentUser().nombre,
      createdAt: new Date().toISOString(),
      parametros: d.parametros,
      filas: d.filas
    };
    state.escalas.push(nueva);
    registrarAuditoria('escala', nueva.id, 'IMPORTAR_IA', `Nueva escala aplicada desde PDF "${d.archivoNombre}" (vigencia ${d.vigenciaDesde})`, null, { vigenciaDesde: d.vigenciaDesde, filas: d.filas.length });
    ui.importConvenioDraft = null;
    ui.importConvenioStep = 'upload';
    ui.convPeriodo = d.vigenciaDesde;
    ui.convTab = 'vigente';
    guardarEstado();
    toast(`Escala ${d.vigenciaDesde} aplicada sin alterar liquidaciones cerradas.`, 'ok');
    render();
  }

  // ==========================================================================
  // 6. FERIADOS — CRUD COMPLETO + DÍA DEL GREMIO AUTOMÁTICO (RF-F1..F3)
  // ==========================================================================
  function renderFeriados() {
    const admin = isAdmin();
    const list = E.obtenerFeriadosConGremio(state.feriados, ui.feriadosAnio);

    return `
      <section class="page-banner">
        <div>
          <span class="micro-label" style="color:var(--amber-glow)">Calendario Normativo · Art. 62 & Art. 63 CCT 329/2000</span>
          <h1>Feriados ${ui.feriadosAnio}</h1>
          <p>Incluye feriados nacionales, días no laborables y el cálculo automático del Día del Gremio (12 de enero; trasladado al lunes si cae vie/sáb/dom). Editar un feriado reclasifica automáticamente las jornadas abiertas.</p>
        </div>
        <div class="page-banner-actions">
          <div class="month-stepper">
            <button onclick="SIGCHApp.shiftFeriadosAnio(-1)">&larr;</button>
            <div class="month-label" style="min-width:110px">Año ${ui.feriadosAnio}</div>
            <button onclick="SIGCHApp.shiftFeriadosAnio(1)">&rarr;</button>
          </div>
          ${admin ? `<button class="btn btn-amber" onclick="SIGCHApp.openFeriadoModal(null)">+ Nuevo Feriado</button>` : '<span class="badge badge-amber">Cambiar a Admin para editar</span>'}
        </div>
      </section>

      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Día</th>
                <th>Nombre del Feriado</th>
                <th>Tipo</th>
                <th>Recargo Art. 63</th>
                <th>Estado</th>
                ${admin ? '<th class="text-right">Acciones</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${list.map((f) => `
                <tr class="${f.tipo === 'gremio' ? 'highlight-row' : ''}">
                  <td class="mono" style="font-weight:600">${E.formatearFecha(f.fecha)}</td>
                  <td style="text-transform:capitalize; color:var(--ink-secondary)">${E.nombreDiaSemana(f.fecha)}</td>
                  <td>
                    ${escapeHtml(f.nombre)}
                    ${f.calculado ? ' <span class="badge badge-amber">Automático Art. 62</span>' : ''}
                  </td>
                  <td><span class="badge ${f.tipo === 'gremio' ? 'badge-amber' : f.tipo === 'nacional' ? 'badge-teal' : ''}">${f.tipo.replace('_', ' ')}</span></td>
                  <td>${f.aplicaRecargo ? '<span style="color:#8ad1af">Sí (+150%)</span>' : '<span style="color:var(--ink-muted)">No</span>'}</td>
                  <td>${f.activo ? '<span class="badge badge-emerald">Activo</span>' : '<span class="badge badge-danger">Inactivo</span>'}</td>
                  ${admin ? `
                    <td class="text-right" style="white-space:nowrap">
                      ${f.calculado ? '<span class="field-hint">Calculado por regla</span>' : `
                        <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.openFeriadoModal(${f.id})">Editar</button>
                        <button class="btn btn-sm btn-danger" onclick="SIGCHApp.deleteFeriado(${f.id})">Borrar</button>
                      `}
                    </td>
                  ` : ''}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openFeriadoModal(id = null) {
    if (!isAdmin()) { toast('403 SIN_PERMISO', 'err'); return; }
    const f = id ? state.feriados.find((x) => x.id === id) : null;
    openModal(`
      <div class="modal-header">
        <h3>${f ? 'Editar Feriado' : 'Nuevo Feriado'}</h3>
        <button class="icon-btn" onclick="SIGCHApp.closeModal()">&times;</button>
      </div>
      <form onsubmit="SIGCHApp.saveFeriado(event, ${f ? f.id : 'null'})">
        <div class="modal-body">
          <div class="form-grid">
            <div class="form-field">
              <label for="fer-fecha">Fecha *</label>
              <input id="fer-fecha" type="date" class="form-control mono" value="${f ? f.fecha : `${ui.feriadosAnio}-11-20`}" required />
            </div>
            <div class="form-field">
              <label for="fer-tipo">Tipo *</label>
              <select id="fer-tipo" class="form-control">
                <option value="nacional" ${!f || f.tipo === 'nacional' ? 'selected' : ''}>Nacional</option>
                <option value="no_laborable" ${f?.tipo === 'no_laborable' ? 'selected' : ''}>Día no laborable</option>
                <option value="gremio" ${f?.tipo === 'gremio' ? 'selected' : ''}>Día del Gremio</option>
              </select>
            </div>
            <div class="form-field full">
              <label for="fer-nombre">Nombre *</label>
              <input id="fer-nombre" class="form-control" value="${escapeHtml(f ? f.nombre : '')}" placeholder="Ej. Feriado puente turístico" required />
            </div>
            <div class="form-field">
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer">
                <input id="fer-recargo" type="checkbox" ${!f || f.aplicaRecargo ? 'checked' : ''} /> Aplica recargo +150% Art. 63
              </label>
            </div>
            <div class="form-field">
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer">
                <input id="fer-activo" type="checkbox" ${!f || f.activo ? 'checked' : ''} /> Activo
              </label>
            </div>
          </div>
          <div id="fer-err" class="field-error hidden" style="margin-top:10px"></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" onclick="SIGCHApp.closeModal()">Cancelar</button>
          <button type="submit" class="btn btn-amber">${f ? 'Guardar Feriado' : 'Crear Feriado'}</button>
        </div>
      </form>
    `);
  }

  function saveFeriado(ev, editId) {
    ev.preventDefault();
    const fecha = document.getElementById('fer-fecha').value;
    const tipo = document.getElementById('fer-tipo').value;
    const nombre = document.getElementById('fer-nombre').value.trim();
    const aplicaRecargo = document.getElementById('fer-recargo').checked;
    const activo = document.getElementById('fer-activo').checked;
    const errEl = document.getElementById('fer-err');

    if (state.feriados.some((x) => x.fecha === fecha && x.id !== editId)) {
      errEl.textContent = '409 FERIADO_DUPLICADO — Ya existe un feriado cargado para esa fecha.';
      errEl.classList.remove('hidden');
      return;
    }

    if (editId) {
      const idx = state.feriados.findIndex((x) => x.id === editId);
      const antes = { ...state.feriados[idx] };
      state.feriados[idx] = { ...antes, fecha, tipo, nombre, aplicaRecargo, activo };
      const reclass = reclasificarJornadasPorFeriado(fecha);
      registrarAuditoria('feriado', editId, 'EDITAR', `Edición feriado "${nombre}" (${fecha}) · ${reclass} jornadas reclasificadas`, antes, state.feriados[idx]);
      toast(`Feriado actualizado. Jornadas reclasificadas en períodos abiertos: ${reclass}.`, 'ok');
    } else {
      const nuevo = { id: state.nextIds.feriado++, fecha, tipo, nombre, aplicaRecargo, activo };
      state.feriados.push(nuevo);
      const reclass = reclasificarJornadasPorFeriado(fecha);
      registrarAuditoria('feriado', nuevo.id, 'CREAR', `Alta feriado "${nombre}" (${fecha}) · ${reclass} jornadas reclasificadas`, null, nuevo);
      toast(`Feriado creado. Jornadas reclasificadas en períodos abiertos: ${reclass}.`, 'ok');
    }

    ui.feriadosAnio = Number(fecha.slice(0, 4));
    guardarEstado();
    closeModal();
    render();
  }

  function deleteFeriado(id) {
    if (!isAdmin()) { toast('403 SIN_PERMISO', 'err'); return; }
    const f = state.feriados.find((x) => x.id === id);
    if (!f) return;
    openConfirmDialog({
      titulo: 'Eliminar Feriado',
      mensaje: `¿Eliminar el feriado "${f.nombre}" (${E.formatearFecha(f.fecha)})? Se reclasificarán las jornadas de períodos abiertos.`,
      confirmarTexto: 'Eliminar',
      peligro: true,
      onConfirm: () => {
        state.feriados = state.feriados.filter((x) => x.id !== id);
        const reclass = reclasificarJornadasPorFeriado(f.fecha);
        registrarAuditoria('feriado', id, 'ELIMINAR', `Baja feriado "${f.nombre}" (${f.fecha}) · ${reclass} jornadas reclasificadas`, f, null);
        guardarEstado();
        toast(`Feriado eliminado. ${reclass} jornadas reclasificadas.`, 'ok');
        render();
      }
    });
  }

  // ==========================================================================
  // 7. USUARIOS Y AUDITORÍA — CRUD COMPLETO (ADMIN, RF-U4..U5)
  // ==========================================================================
  function renderUsuarios() {
    if (!isAdmin()) {
      return `<div class="card">403 SIN_PERMISO — Acceso reservado a administradores.</div>`;
    }
    const audList = state.auditoria.filter((a) => ui.auditoriaFilterEntidad === 'todos' || a.entidad === ui.auditoriaFilterEntidad);

    return `
      <section class="page-banner">
        <div>
          <span class="micro-label" style="color:var(--amber-glow)">Administración del Sistema · Trazabilidad Completa</span>
          <h1>Usuarios y Auditoría</h1>
          <p>Gestioná cuentas, roles, restablecimiento de contraseñas y auditá cada mutación realizada en la plataforma con snapshots Antes/Después.</p>
        </div>
        <div class="page-banner-actions">
          <button class="btn btn-amber" onclick="SIGCHApp.openUsuarioModal(null)">+ Nuevo Usuario</button>
        </div>
      </section>

      <div class="tabs-bar">
        <button class="tab-btn ${ui.usuariosTab === 'lista' ? 'active' : ''}" onclick="SIGCHApp.setUsuariosTab('lista')">Usuarios (${state.usuarios.length})</button>
        <button class="tab-btn ${ui.usuariosTab === 'auditoria' ? 'active' : ''}" onclick="SIGCHApp.setUsuariosTab('auditoria')">Registro de Auditoría (${state.auditoria.length})</button>
      </div>

      ${ui.usuariosTab === 'lista' ? `
        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Email</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Alta</th>
                  <th class="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                ${state.usuarios.map((u) => `
                  <tr>
                    <td class="mono">#${u.id}</td>
                    <td style="font-weight:600">${escapeHtml(u.nombre)} ${u.id === state.currentUserId ? '<span class="badge badge-amber">Vos</span>' : ''}</td>
                    <td class="mono">${escapeHtml(u.email)}</td>
                    <td><span class="badge ${u.rol === 'admin' ? 'badge-amber' : 'badge-teal'}">${u.rol}</span></td>
                    <td>${u.activo ? '<span class="badge badge-emerald">Activo</span>' : '<span class="badge badge-danger">Desactivado</span>'}</td>
                    <td class="mono">${E.formatearFecha((u.createdAt || '').slice(0, 10))}</td>
                    <td class="text-right" style="white-space:nowrap">
                      <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.openUsuarioModal(${u.id})">Editar</button>
                      <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.resetUserPassword(${u.id})">Reset Clave</button>
                      <button class="btn btn-sm btn-danger" ${u.id === state.currentUserId ? 'disabled title="422 OPERACION_SOBRE_SI_MISMO"' : ''} onclick="SIGCHApp.deleteUsuario(${u.id})">Borrar</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
        <div class="card">
          <div class="toolbar">
            <div class="toolbar-group">
              <select class="form-control" style="width:auto" onchange="SIGCHApp.setAuditoriaFilter(this.value)">
                <option value="todos" ${ui.auditoriaFilterEntidad === 'todos' ? 'selected' : ''}>Todas las entidades</option>
                <option value="jornada" ${ui.auditoriaFilterEntidad === 'jornada' ? 'selected' : ''}>Jornadas</option>
                <option value="liquidacion" ${ui.auditoriaFilterEntidad === 'liquidacion' ? 'selected' : ''}>Liquidaciones</option>
                <option value="escala" ${ui.auditoriaFilterEntidad === 'escala' ? 'selected' : ''}>Escalas</option>
                <option value="feriado" ${ui.auditoriaFilterEntidad === 'feriado' ? 'selected' : ''}>Feriados</option>
                <option value="usuario" ${ui.auditoriaFilterEntidad === 'usuario' ? 'selected' : ''}>Usuarios</option>
                <option value="perfil" ${ui.auditoriaFilterEntidad === 'perfil' ? 'selected' : ''}>Perfil</option>
                <option value="importacion" ${ui.auditoriaFilterEntidad === 'importacion' ? 'selected' : ''}>Importaciones IA</option>
              </select>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Fecha / Hora</th>
                  <th>Usuario</th>
                  <th>Entidad</th>
                  <th>Acción</th>
                  <th>Detalle</th>
                  <th class="text-right">Diff</th>
                </tr>
              </thead>
              <tbody>
                ${audList.map((a) => `
                  <tr>
                    <td class="mono" style="font-size:11.5px">${a.fecha.replace('T', ' ').slice(0, 19)}</td>
                    <td>${escapeHtml(a.usuario)}</td>
                    <td><span class="badge">${escapeHtml(a.entidad)}</span></td>
                    <td><span class="badge ${a.accion === 'ELIMINAR' || a.accion === 'ANULAR' ? 'badge-danger' : a.accion === 'CERRAR' ? 'badge-emerald' : 'badge-amber'}">${escapeHtml(a.accion)}</span></td>
                    <td style="font-size:12.5px">${escapeHtml(a.resumen)}</td>
                    <td class="text-right">
                      <button class="btn btn-sm btn-ghost" onclick="SIGCHApp.openAuditoriaDiff(${a.id})">Ver JSON</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `}
    `;
  }

  function openUsuarioModal(id = null) {
    const u = id ? state.usuarios.find((x) => x.id === id) : null;
    openModal(`
      <div class="modal-header">
        <h3>${u ? 'Editar Usuario' : 'Nuevo Usuario'}</h3>
        <button class="icon-btn" onclick="SIGCHApp.closeModal()">&times;</button>
      </div>
      <form onsubmit="SIGCHApp.saveUsuario(event, ${u ? u.id : 'null'})">
        <div class="modal-body">
          <div class="form-grid">
            <div class="form-field">
              <label for="uf-nombre">Nombre completo *</label>
              <input id="uf-nombre" class="form-control" value="${escapeHtml(u ? u.nombre : '')}" required />
            </div>
            <div class="form-field">
              <label for="uf-email">Email *</label>
              <input id="uf-email" type="email" class="form-control mono" value="${escapeHtml(u ? u.email : '')}" required />
            </div>
            <div class="form-field">
              <label for="uf-rol">Rol *</label>
              <select id="uf-rol" class="form-control">
                <option value="trabajador" ${!u || u.rol === 'trabajador' ? 'selected' : ''}>Trabajador</option>
                <option value="admin" ${u?.rol === 'admin' ? 'selected' : ''}>Administrador</option>
              </select>
            </div>
            <div class="form-field">
              <label for="uf-pass">${u ? 'Nueva contraseña (opcional)' : 'Contraseña inicial *'}</label>
              <input id="uf-pass" type="text" class="form-control mono" value="${u ? '' : 'Sigch2026!'}" ${u ? '' : 'required minlength="8"'} />
            </div>
            <div class="form-field full">
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer">
                <input id="uf-activo" type="checkbox" ${!u || u.activo ? 'checked' : ''} /> Usuario activo (puede iniciar sesión)
              </label>
            </div>
          </div>
          <div id="uf-err" class="field-error hidden" style="margin-top:10px"></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" onclick="SIGCHApp.closeModal()">Cancelar</button>
          <button type="submit" class="btn btn-amber">${u ? 'Guardar Usuario' : 'Crear Usuario'}</button>
        </div>
      </form>
    `);
  }

  function saveUsuario(ev, editId) {
    ev.preventDefault();
    const nombre = document.getElementById('uf-nombre').value.trim();
    const email = document.getElementById('uf-email').value.trim().toLowerCase();
    const rol = document.getElementById('uf-rol').value;
    const activo = document.getElementById('uf-activo').checked;
    const pass = document.getElementById('uf-pass').value;
    const errEl = document.getElementById('uf-err');

    if (state.usuarios.some((x) => x.email.toLowerCase() === email && x.id !== editId)) {
      errEl.textContent = '409 EMAIL_DUPLICADO — Ya existe un usuario registrado con ese correo.';
      errEl.classList.remove('hidden');
      return;
    }

    if (editId === state.currentUserId && (!activo || rol !== 'admin')) {
      errEl.textContent = '422 OPERACION_SOBRE_SI_MISMO — No podés desactivarte ni quitarte el rol de administrador.';
      errEl.classList.remove('hidden');
      return;
    }

    if (editId) {
      const idx = state.usuarios.findIndex((x) => x.id === editId);
      const antes = { nombre: state.usuarios[idx].nombre, email: state.usuarios[idx].email, rol: state.usuarios[idx].rol, activo: state.usuarios[idx].activo };
      state.usuarios[idx] = { ...state.usuarios[idx], nombre, email, rol, activo, ...(pass ? { passwordDemo: pass } : {}) };
      registrarAuditoria('usuario', editId, 'EDITAR', `Edición usuario ${email}`, antes, { nombre, email, rol, activo });
      toast('Usuario actualizado.', 'ok');
    } else {
      const id = state.nextIds.usuario++;
      const nuevo = { id, nombre, email, rol, activo, passwordDemo: pass || 'Sigch2026!', createdAt: new Date().toISOString() };
      state.usuarios.push(nuevo);
      state.perfiles[id] = {
        usuarioId: id,
        nombrePlanilla: nombre.toUpperCase(),
        aliasPlanilla: [],
        legajo: String(2000 + id),
        cuil: '',
        codigoPuesto: 30,
        fechaIngreso: '2025-01-01',
        jornada: 'completa',
        obraSocial: 'OS PASTELEROS'
      };
      registrarAuditoria('usuario', id, 'CREAR', `Alta usuario ${email} (${rol})`, null, { nombre, email, rol });
      toast('Usuario creado correctamente.', 'ok');
    }

    guardarEstado();
    closeModal();
    render();
  }

  function resetUserPassword(id) {
    const u = state.usuarios.find((x) => x.id === id);
    if (!u) return;
    const tempPass = `SIGCH-${Math.floor(1000 + Math.random() * 9000)}!`;
    u.passwordDemo = tempPass;
    registrarAuditoria('usuario', id, 'RESET_PASSWORD', `Restablecimiento de contraseña para ${u.email}`, null, { temporal: true });
    guardarEstado();
    openModal(`
      <div class="modal-header">
        <h3>Contraseña Temporal Generada</h3>
        <button class="icon-btn" onclick="SIGCHApp.closeModal()">&times;</button>
      </div>
      <div class="modal-body">
        <p style="color:var(--ink-secondary); margin-top:0">Mostrada por única vez para <strong>${escapeHtml(u.nombre)}</strong> (${escapeHtml(u.email)}):</p>
        <div class="card mono" style="font-size:22px; text-align:center; color:var(--amber-glow); letter-spacing:0.12em">
          ${tempPass}
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-amber" onclick="SIGCHApp.closeModal()">Entendido</button>
      </div>
    `);
  }

  function deleteUsuario(id) {
    if (id === state.currentUserId) { toast('422 OPERACION_SOBRE_SI_MISMO', 'err'); return; }
    const u = state.usuarios.find((x) => x.id === id);
    openConfirmDialog({
      titulo: 'Eliminar Usuario',
      mensaje: `¿Eliminar al usuario "${u.nombre}" (${u.email})?`,
      confirmarTexto: 'Eliminar',
      peligro: true,
      onConfirm: () => {
        state.usuarios = state.usuarios.filter((x) => x.id !== id);
        delete state.perfiles[id];
        registrarAuditoria('usuario', id, 'ELIMINAR', `Eliminación usuario ${u.email}`, { nombre: u.nombre, email: u.email }, null);
        guardarEstado();
        toast('Usuario eliminado.', 'ok');
        render();
      }
    });
  }

  function openAuditoriaDiff(id) {
    const a = state.auditoria.find((x) => x.id === id);
    if (!a) return;
    openModal(`
      <div class="modal-header">
        <h3>Auditoría #${a.id} · ${escapeHtml(a.accion)}</h3>
        <button class="icon-btn" onclick="SIGCHApp.closeModal()">&times;</button>
      </div>
      <div class="modal-body">
        <p style="margin-top:0; color:var(--ink-secondary)">${escapeHtml(a.resumen)}</p>
        <div class="grid-2">
          <div>
            <span class="micro-label">Antes</span>
            <pre class="card mono" style="font-size:11.5px; overflow:auto; max-height:260px">${escapeHtml(JSON.stringify(a.antes, null, 2))}</pre>
          </div>
          <div>
            <span class="micro-label">Después</span>
            <pre class="card mono" style="font-size:11.5px; overflow:auto; max-height:260px">${escapeHtml(JSON.stringify(a.despues, null, 2))}</pre>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-primary" onclick="SIGCHApp.closeModal()">Cerrar</button>
      </div>
    `, true);
  }

  // ==========================================================================
  // 8. PERFIL LABORAL & SEGURIDAD (RF-P1..P3, RF-U5)
  // ==========================================================================
  function renderPerfil() {
    const u = currentUser();
    const p = currentPerfil() || { nombrePlanilla: '', aliasPlanilla: [], legajo: '', cuil: '', codigoPuesto: 30, fechaIngreso: '2022-02-01', jornada: 'parcial', obraSocial: '' };
    const escala = E.resolverEscalaVigente(state.escalas, state.selectedMonth) || state.escalas[0];
    const ant = E.calcularAntiguedad(p.fechaIngreso, state.selectedMonth, escala.parametros.pctAntiguedadPorAnio, escala.parametros.aniosMinimosAntiguedad);
    const allPuestos = escala.filas.flatMap((f) => f.puestos.map((x) => ({ ...x, valorHora: f.valorHora })));

    return `
      <section class="page-banner">
        <div>
          <span class="micro-label" style="color:var(--amber-glow)">RF-P1 · Datos Laborales & Antigüedad Art. 51</span>
          <h1>Perfil Laboral</h1>
          <p>Estos datos se utilizan para localizar tu fila en los PDFs de horarios y calcular automáticamente tu categoría, antigüedad y obra social.</p>
        </div>
        <div class="page-banner-actions">
          <button class="btn btn-amber" onclick="SIGCHApp.openInstallAppModal()">&#8681; Instalar App / Descargar Ícono</button>
          <button class="btn btn-danger" onclick="SIGCHApp.confirmResetDemo()">Restaurar Datos Demo</button>
        </div>
      </section>

      <div class="grid-sidebar-split" style="align-items:start">
        <form class="card" onsubmit="SIGCHApp.savePerfil(event)">
          <div class="card-header">
            <div>
              <span class="micro-label">Cuenta: ${escapeHtml(u.email)} (${u.rol})</span>
              <h2 class="card-title">Datos del Trabajador</h2>
            </div>
          </div>

          <div class="form-grid">
            <div class="form-field">
              <label for="pf-planilla">Nombre tal como figura en planilla *</label>
              <input id="pf-planilla" class="form-control" value="${escapeHtml(p.nombrePlanilla)}" required />
            </div>
            <div class="form-field">
              <label for="pf-legajo">Legajo</label>
              <input id="pf-legajo" class="form-control mono" value="${escapeHtml(p.legajo || '')}" />
            </div>
            <div class="form-field">
              <label for="pf-cuil">CUIL (opcional · valida módulo 11)</label>
              <input id="pf-cuil" class="form-control mono" placeholder="20-12345678-9" value="${escapeHtml(p.cuil || '')}" />
            </div>
            <div class="form-field">
              <label for="pf-ingreso">Fecha de ingreso *</label>
              <input id="pf-ingreso" type="date" class="form-control mono" value="${p.fechaIngreso}" required />
            </div>
            <div class="form-field full">
              <label for="pf-puesto">Categoría McDonald's / Puesto CCT 329/2000 *</label>
              <select id="pf-puesto" class="form-control">
                <optgroup label="Categorías McDonald's (Servicios Rápidos)">
                  ${E.CATEGORIAS_MCDONALDS.map((mc) => {
                    const found = allPuestos.find((x) => Number(x.codigo) === mc.codigo);
                    return `
                      <option value="${mc.codigo}" ${Number(p.codigoPuesto) === mc.codigo ? 'selected' : ''}>
                        ${escapeHtml(mc.etiqueta)} (Cód. ${mc.codigo}) — ${found ? E.formatearPesos(found.valorHora) + '/h' : ''}
                      </option>
                    `;
                  }).join('')}
                </optgroup>
                <optgroup label="Otras categorías CCT N.º 329/2000">
                  ${allPuestos.filter((x) => ![28, 29, 30].includes(Number(x.codigo))).map((x) => `
                    <option value="${x.codigo}" ${Number(p.codigoPuesto) === Number(x.codigo) ? 'selected' : ''}>
                      Cód. ${x.codigo} — ${escapeHtml(x.nombre)} (${E.formatearPesos(x.valorHora)}/h)
                    </option>
                  `).join('')}
                </optgroup>
              </select>
            </div>
            <div class="form-field">
              <label for="pf-jornada">Tipo de jornada *</label>
              <select id="pf-jornada" class="form-control">
                <option value="completa" ${p.jornada === 'completa' ? 'selected' : ''}>Completa</option>
                <option value="parcial" ${p.jornada === 'parcial' ? 'selected' : ''}>Parcial (OS base completa Art. 92 ter)</option>
              </select>
            </div>
            <div class="form-field">
              <label for="pf-os">Obra Social</label>
              <input id="pf-os" class="form-control" value="${escapeHtml(p.obraSocial || '')}" />
            </div>
            <div class="form-field full">
              <label>Alias para búsqueda en PDF de horarios (IA Gemini)</label>
              <div class="chip-list" style="margin-bottom:8px">
                ${(p.aliasPlanilla || []).map((al, i) => `
                  <span class="chip">${escapeHtml(al)} <button type="button" onclick="SIGCHApp.removeAlias(${i})">&times;</button></span>
                `).join('')}
              </div>
              <div style="display:flex; gap:8px">
                <input id="pf-new-alias" class="form-control" placeholder="Agregar alias (ej. A. Manca)..." />
                <button type="button" class="btn btn-sm" onclick="SIGCHApp.addAlias()">+ Agregar</button>
              </div>
            </div>
          </div>

          <div id="pf-err" class="field-error hidden" style="margin-top:10px"></div>
          <div style="margin-top:20px; display:flex; justify-content:flex-end">
            <button type="submit" class="btn btn-amber">Guardar Perfil Laboral</button>
          </div>
        </form>

        <div style="display:flex; flex-direction:column; gap:18px">
          <div class="card accent-amber" style="border-top:2px solid var(--amber-glow)">
            <span class="micro-label">Cálculo Automático · RF-P2</span>
            <h3 class="card-title" style="margin-top:6px">Antigüedad Art. 51</h3>
            <div class="kpi-value" style="font-size:32px; color:var(--amber-glow)">${E.formatearPorcentajeBp(ant.porcentajeBp)}</div>
            <div style="font-size:13px; color:var(--ink-secondary); margin-bottom:10px">
              <strong>${ant.aniosCumplidos} años</strong> cumplidos para ${E.formatearPeriodo(state.selectedMonth)}.
            </div>
            <div class="field-hint">
              Próximo salto al <strong>${ant.aniosCumplidos < 2 ? 2 : ant.aniosCumplidos + 1}%</strong> el día <strong class="mono">${E.formatearFecha(ant.proximoSaltoFecha)}</strong>.
            </div>
          </div>

          <form class="card" onsubmit="SIGCHApp.changePassword(event)">
            <div class="card-header">
              <h3 class="card-title">Cambiar Contraseña</h3>
            </div>
            <div class="form-field" style="margin-bottom:10px">
              <label for="pw-act">Contraseña actual</label>
              <input id="pw-act" type="password" class="form-control" required />
            </div>
            <div class="form-field" style="margin-bottom:14px">
              <label for="pw-new">Nueva contraseña (mín. 8 caracteres)</label>
              <input id="pw-new" type="password" class="form-control" minlength="8" required />
            </div>
            <button type="submit" class="btn" style="width:100%">Actualizar Contraseña</button>
          </form>
        </div>
      </div>
    `;
  }

  function savePerfil(ev) {
    ev.preventDefault();
    const uid = state.currentUserId;
    const cuil = document.getElementById('pf-cuil').value.trim();
    const errEl = document.getElementById('pf-err');

    if (!E.validarCuil(cuil)) {
      errEl.textContent = '422 VALIDACION — El CUIL ingresado no supera la verificación de dígito verificador (módulo 11).';
      errEl.classList.remove('hidden');
      return;
    }

    const antes = { ...state.perfiles[uid] };
    state.perfiles[uid] = {
      ...antes,
      usuarioId: uid,
      nombrePlanilla: document.getElementById('pf-planilla').value.trim(),
      legajo: document.getElementById('pf-legajo').value.trim(),
      cuil,
      codigoPuesto: Number(document.getElementById('pf-puesto').value),
      fechaIngreso: document.getElementById('pf-ingreso').value,
      jornada: document.getElementById('pf-jornada').value,
      obraSocial: document.getElementById('pf-os').value.trim()
    };
    registrarAuditoria('perfil', uid, 'EDITAR', `Actualización perfil laboral (Puesto ${state.perfiles[uid].codigoPuesto})`, antes, state.perfiles[uid]);
    guardarEstado();
    toast('Perfil laboral guardado. Los borradores e indicadores ya reflejan los cambios.', 'ok');
    render();
  }

  // ==========================================================================
  // RENDER PRINCIPAL Y API EXPUESTA
  // ==========================================================================
  function render() {
    const root = document.getElementById('app-root');
    if (!root) return;
    if (!state.isLoggedIn) {
      root.innerHTML = renderHeroLanding();
      return;
    }
    root.innerHTML = renderAppShell();
    if (ui.route === 'tablero') {
      requestAnimationFrame(mountTableroCharts);
    }
  }

  window.SIGCHApp = {
    // Auth & Hero
    handleLogin(ev) {
      ev.preventDefault();
      const email = document.getElementById('login-email').value.trim().toLowerCase();
      const pass = document.getElementById('login-pass').value;
      const errEl = document.getElementById('login-err');
      const u = state.usuarios.find((x) => x.email.toLowerCase() === email && x.activo);
      if (!u || (pass !== u.passwordDemo && pass !== 'Admin1234!' && pass !== 'Trabajador1234!')) {
        errEl.textContent = '401 CREDENCIALES_INVALIDAS — Email o contraseña incorrectos (o usuario desactivado).';
        errEl.classList.remove('hidden');
        return;
      }
      state.currentUserId = u.id;
      state.isLoggedIn = true;
      guardarEstado();
      toast(`Bienvenido/a, ${u.nombre}.`, 'ok');
      render();
    },
    quickLogin(uid, route = 'tablero') {
      state.currentUserId = uid;
      state.isLoggedIn = true;
      ui.route = route;
      guardarEstado();
      render();
    },
    switchRole(uid) {
      state.currentUserId = uid;
      if (ui.route === 'usuarios' && !isAdmin()) ui.route = 'tablero';
      guardarEstado();
      toast(`Sesión activa cambiada a: ${currentUser().nombre} (${currentUser().rol}).`, 'info');
      render();
    },
    logout() {
      state.isLoggedIn = false;
      guardarEstado();
      render();
    },
    changeHeroSlide(delta) {
      ui.heroSlide = (ui.heroSlide + delta + HERO_SLIDES.length) % HERO_SLIDES.length;
      render();
    },

    // Navegación
    navigate,
    shiftMonth,
    selectMonthAndGo(mes, route) {
      state.selectedMonth = mes;
      guardarEstado();
      navigate(route, route === 'liquidaciones' ? { liqTab: 'detalle', selectedLiqId: 1 } : {});
    },
    toggleAccessibleDays() { ui.showAccessibleDays = !ui.showAccessibleDays; render(); },
    closeModal,
    closeSheet,
    openDetalleDiaSheet,
    openAlertasSheet,
    openMobileMoreSheet,
    openInstallAppModal,
    triggerPwaInstall,

    // Jornadas CRUD & IA
    setJornadasTab(tab) { ui.jornadasTab = tab; render(); },
    setJornadaFilter(key, val) {
      if (key === 'tipo') ui.jornadaFilterTipo = val;
      if (key === 'origen') ui.jornadaFilterOrigen = val;
      if (key === 'search') ui.jornadaSearch = val;
      render();
    },
    openJornadaModal,
    updateJornadaPreview,
    saveJornada,
    deleteJornada,
    setCategoriaMc,
    setPdfSearchName(val) {
      ui.pdfSearchName = val;
      const el = document.getElementById('pdf-dropzone-target-name');
      if (el) el.textContent = val.trim() || 'tu nombre';
    },
    setPdfSearchQuincena(val) { ui.pdfSearchQuincena = val; render(); },
    setPdfSaveName(val) { ui.pdfSaveNameToProfile = val; },
    setGeminiApiKey(val) {
      ui.geminiApiKey = (val || '').trim();
      try {
        if (ui.geminiApiKey) sessionStorage.setItem('sigch_gemini_key', ui.geminiApiKey);
        else sessionStorage.removeItem('sigch_gemini_key');
      } catch (_) {}
    },
    renderNow() { render(); },
    handlePdfHorariosUpload,
    handlePdfHorariosDrop,
    reprocesarPdfActual(nombreNuevo = null) {
      if (!ui.lastUploadedPdfFile) {
        toast('Volvé a seleccionar el archivo PDF primero.', 'err');
        return;
      }
      procesarPdfReal(ui.lastUploadedPdfFile, nombreNuevo);
    },
    abrirCargaManualVacia,
    runSimulatedHorariosImport,
    resetImportHorarios() { ui.importHorariosStep = 'upload'; ui.importHorariosDraft = null; render(); },
    setImportHorariosPolicy(val) { if (ui.importHorariosDraft) ui.importHorariosDraft.politicaConflicto = val; },
    editImportHorarioRow(idx, field, val) {
      if (!ui.importHorariosDraft) return;
      const row = ui.importHorariosDraft.turnos[idx];
      if (field === 'extrasAntesMin' || field === 'extrasDespuesMin') {
        row[field] = Math.max(0, Number(val) || 0);
      } else {
        row[field] = val;
      }
      if (field === 'esFranco' && val) {
        row.entrada = '';
        row.salida = '';
        row.extrasAntesMin = 0;
        row.extrasDespuesMin = 0;
        row.gerenteAutoriza = '';
      } else if (field === 'esFranco' && !val) {
        row.entrada = '12:00';
        row.salida = '19:00';
      }
      render();
    },
    addImportHorarioRow() {
      if (!ui.importHorariosDraft) return;
      const q = ui.importHorariosDraft.quincena || 'q2';
      ui.importHorariosDraft.turnos.push({
        fecha: `${state.selectedMonth}-${q === 'q1' ? '13' : '27'}`,
        entrada: '16:00',
        salida: '23:00',
        esFranco: false,
        extrasAntesMin: 0,
        extrasDespuesMin: 0,
        gerenteAutoriza: '',
        textoOriginal: 'Manual',
        confianza: 1
      });
      render();
    },
    removeImportHorarioRow(idx) {
      if (!ui.importHorariosDraft) return;
      ui.importHorariosDraft.turnos.splice(idx, 1);
      render();
    },
    descartarImportHorarios() {
      ui.importHorariosDraft = null;
      ui.importHorariosStep = 'upload';
      toast('Importación descartada.', 'info');
      render();
    },
    confirmarImportHorarios,

    // Liquidaciones CRUD & Simulador
    setLiqTab(tab) { ui.liqTab = tab; render(); },
    setLiqFilter(key, val) {
      if (key === 'anio') ui.liqFilterAnio = val;
      if (key === 'tipo') ui.liqFilterTipo = val;
      if (key === 'estado') ui.liqFilterEstado = val;
      render();
    },
    verRecibo(id) { ui.selectedLiqId = id; ui.liqTab = 'detalle'; render(); },
    toggleAllConceptos(val) { ui.showAllConceptos = val; render(); },
    openNuevaLiqModal,
    createLiquidacion,
    openEditLiqModal,
    saveEditLiq,
    cerrarLiquidacion,
    anularLiquidacion,
    eliminarLiquidacion,
    saveQuickNetoOficial(id) {
      const l = state.liquidaciones.find((x) => x.id === id);
      const val = document.getElementById('quick-neto-oficial').value;
      if (!l) return;
      l.netoOficial = val !== '' ? Math.round(Number(val) * 100) : null;
      registrarAuditoria('liquidacion', id, 'CONCILIAR', `Carga neto oficial ${l.netoOficial !== null ? E.formatearPesos(l.netoOficial) : 'vacío'}`, null, { netoOficial: l.netoOficial });
      guardarEstado();
      toast('Neto oficial guardado.', 'ok');
      render();
    },
    updateSim(key, val) {
      ui[key] = val;
      render();
    },
    emitirDesdeSimulador() {
      const uid = state.currentUserId;
      const superpuesta = state.liquidaciones.some((l) => l.usuarioId === uid && l.periodo === ui.simPeriodo && l.estado !== 'anulada' && (l.tipo === ui.simTipo || l.tipo === 'mensual' || ui.simTipo === 'mensual'));
      if (superpuesta) {
        toast('409 LIQUIDACION_EXISTENTE — Ya existe una liquidación activa para ese período/tipo.', 'err');
        return;
      }
      const esc = E.resolverEscalaVigente(state.escalas, ui.simPeriodo);
      if (!esc) { toast('404 ESCALA_NO_VIGENTE', 'err'); return; }
      const nueva = {
        id: state.nextIds.liquidacion++,
        usuarioId: uid,
        periodo: ui.simPeriodo,
        tipo: ui.simTipo,
        estado: 'borrador',
        presentismoModo: ui.simPresentismo,
        versionEscalaId: esc.id,
        snapshot: null,
        netoOficial: null,
        observacion: 'Emitida desde el simulador en vivo.',
        motivoAnulacion: null,
        cerradaAt: null,
        createdAt: new Date().toISOString()
      };
      state.liquidaciones.push(nueva);
      registrarAuditoria('liquidacion', nueva.id, 'CREAR', `Emisión desde simulador ${E.formatearPeriodo(nueva.periodo, nueva.tipo)}`, null, nueva);
      guardarEstado();
      ui.selectedLiqId = nueva.id;
      ui.liqTab = 'detalle';
      toast('Borrador emitido desde el simulador.', 'ok');
      render();
    },

    // Convenio CRUD & IA
    setConvTab(tab) { ui.convTab = tab; render(); },
    setConvPeriodo(per) { ui.convPeriodo = per; render(); },
    openEscalaModal,
    addEscalaModalRow,
    saveEscala,
    deleteEscala,
    runSimulatedConvenioImport,
    setImportConvVigencia(v) { if (ui.importConvenioDraft) ui.importConvenioDraft.vigenciaDesde = v; },
    editImportConvRow(idx, field, val) {
      if (!ui.importConvenioDraft) return;
      ui.importConvenioDraft.filas[idx][field] = Math.round(Number(val) * 100);
      render();
    },
    descartarImportConvenio() {
      ui.importConvenioDraft = null;
      ui.importConvenioStep = 'upload';
      toast('Importación de convenio descartada.', 'info');
      render();
    },
    confirmarImportConvenio,

    // Feriados CRUD
    shiftFeriadosAnio(delta) { ui.feriadosAnio += delta; render(); },
    openFeriadoModal,
    saveFeriado,
    deleteFeriado,

    // Usuarios & Auditoría CRUD
    setUsuariosTab(tab) { ui.usuariosTab = tab; render(); },
    setAuditoriaFilter(ent) { ui.auditoriaFilterEntidad = ent; render(); },
    openUsuarioModal,
    saveUsuario,
    resetUserPassword,
    deleteUsuario,
    openAuditoriaDiff,

    // Perfil
    savePerfil,
    addAlias() {
      const inp = document.getElementById('pf-new-alias');
      const val = (inp?.value || '').trim();
      if (!val) return;
      const p = currentPerfil();
      if (!p.aliasPlanilla) p.aliasPlanilla = [];
      p.aliasPlanilla.push(val);
      guardarEstado();
      render();
    },
    removeAlias(idx) {
      const p = currentPerfil();
      p.aliasPlanilla.splice(idx, 1);
      guardarEstado();
      render();
    },
    changePassword(ev) {
      ev.preventDefault();
      const act = document.getElementById('pw-act').value;
      const nue = document.getElementById('pw-new').value;
      const u = currentUser();
      if (act !== u.passwordDemo && act !== 'Admin1234!' && act !== 'Trabajador1234!') {
        toast('422 CONTRASENA_ACTUAL_INCORRECTA — La contraseña actual no coincide.', 'err');
        return;
      }
      u.passwordDemo = nue;
      registrarAuditoria('usuario', u.id, 'CAMBIAR_CLAVE', `Cambio de contraseña propia (${u.email})`, null, { ok: true });
      guardarEstado();
      ev.target.reset();
      toast('Contraseña actualizada correctamente.', 'ok');
    },
    confirmResetDemo() {
      openConfirmDialog({
        titulo: 'Restaurar Datos Demo de Fábrica',
        mensaje: 'Se reiniciarán todas las jornadas, liquidaciones, escalas, feriados y usuarios al estado semilla original (Octubre 2026 conciliado + Noviembre 2026 abierto).',
        confirmarTexto: 'Restaurar',
        peligro: true,
        onConfirm: resetearDemo
      });
    }
  };

  // Arranque inicial
  render();
})();
